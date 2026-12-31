<?php

namespace App\Providers;

use App\Actions\ActivateSubscriptionAccess;
use App\Actions\AdoptSubscriptionPaymentMethod;
use App\Actions\ReportFirstPayment;
use App\Enums\Plan;
use App\Mail\Billing\SubscriptionCancelledForNonPayment;
use App\Models\PersonalAccessToken;
use App\Models\User;
use App\Services\AccountParker;
use App\Services\AccountQuota;
use App\Services\Analytics\AnalyticsManager;
use App\Services\Analytics\Metrics\MetricHealthRecorder;
use App\Services\ConnectedAssistants;
use App\Services\FreeTrial;
use App\Services\OAuth\OAuthManager;
use App\Services\OAuth\PlatformSwitches;
use App\Services\Posts\FirstPostReporter;
use App\Services\Publishing\PublishManager;
use App\Services\SubscriptionLapse;
use App\Services\TeamMembershipManager;
use App\Support\SentryUser;
use Dedoc\Scramble\Scramble;
use Dedoc\Scramble\Support\Generator\OpenApi;
use Dedoc\Scramble\Support\Generator\SecurityScheme;
use Illuminate\Auth\Events\Authenticated;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Middleware\TrustProxies;
use Illuminate\Http\Request;
use Illuminate\Routing\Route;
use Illuminate\Routing\Router;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Laravel\Cashier\Cashier;
use Laravel\Cashier\Events\WebhookHandled;
use Laravel\Passport\Passport;
use Laravel\Pennant\Middleware\EnsureFeaturesAreActive;
use Laravel\Sanctum\Events\TokenAuthenticated;
use Laravel\Sanctum\Sanctum;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     *
     * These are scoped, because they remember things for one request or job. A
     * singleton would keep them for a queue worker's whole life.
     */
    public function register(): void
    {
        $this->app->scoped(PlatformSwitches::class);
        $this->app->scoped(OAuthManager::class);
        $this->app->singleton(PublishManager::class);
        $this->app->scoped(AnalyticsManager::class);
        $this->app->singleton(AccountQuota::class);
        $this->app->scoped(MetricHealthRecorder::class);
        $this->app->scoped(FirstPostReporter::class);

        Cashier::ignoreRoutes();

        /**
         * A failed payment must not end the plan while Stripe still retries it.
         *
         * Stripe is set to cancel the subscription after its last retry, which
         * is what ends the access.
         */
        Cashier::keepPastDueSubscriptionsActive();

        /**
         * Nothing here uses the device grant, and its routes would fail without
         * a view. Set in register() because Passport reads it while booting.
         */
        Passport::$deviceCodeGrantEnabled = false;
    }

    public function boot(): void
    {
        // Behave as if a page behind a disabled flag doesn't exist.
        EnsureFeaturesAreActive::whenInactive(fn () => abort(404));

        Sanctum::usePersonalAccessTokenModel(PersonalAccessToken::class);

        /**
         * Dev tunnels forward plain HTTP, so trust their headers or every URL
         * would start with http://. Production uses TRUSTED_PROXIES instead.
         */
        if ($this->app->environment('local')) {
            TrustProxies::at(['127.0.0.1', '::1']);
        } elseif ($proxies = config('app.trusted_proxies')) {
            TrustProxies::at($proxies === '*' ? '*' : explode(',', $proxies));
        }

        $this->configurePassport();

        /**
         * Name the user on error reports. The session guard and Sanctum fire
         * different events. Queued jobs use the IdentifyUser middleware.
         */
        Event::listen(function (Authenticated $event): void {
            SentryUser::identify($event->user->getAuthIdentifier());
        });

        Event::listen(function (TokenAuthenticated $event): void {
            SentryUser::identify($event->token->tokenable_id);
        });

        /**
         * Handle every Stripe event in one listener, because Cashier calls all
         * of them on every delivery.
         *
         * WebhookHandled fires after Cashier has updated the subscription.
         * Nothing here is queued, so a failure makes Stripe send the event
         * again, and every branch can safely run twice.
         */
        Event::listen(function (WebhookHandled $event): void {
            $data = $event->payload['data']['object'] ?? [];

            /** Subscription events name their customer; customer events are the customer. */
            $customerId = $data['customer'] ?? (($data['object'] ?? null) === 'customer' ? ($data['id'] ?? null) : null);

            if (! is_string($customerId)) {
                return;
            }

            /**
             * A deleted account's Stripe customer still sends events, so there
             * may be no user.
             */
            $user = Cashier::findBillable($customerId);

            if (! $user) {
                return;
            }

            match ($event->payload['type'] ?? null) {
                'customer.subscription.created',
                'customer.subscription.updated' => $this->handleSubscriptionLive($user, $data),
                'customer.subscription.deleted' => $this->handleSubscriptionEnded($user, $data),
                /**
                 * Cashier has just updated the default payment method.
                 */
                'customer.updated' => app(FreeTrial::class)->reportConversion($user),
                'invoice.payment_succeeded' => app(ReportFirstPayment::class)->handle($user, $data),
                default => null,
            };
        });

        RateLimiter::for('signin', function (Request $request) {
            $email = Str::lower((string) $request->input('email'));

            return [
                Limit::perMinute(5)->by($email.'|'.$request->ip()),
                Limit::perMinute(20)->by($request->ip()),
            ];
        });

        RateLimiter::for('signup', function (Request $request) {
            return Limit::perMinute(3)->by($request->ip());
        });

        /**
         * Also limited per address, so nobody can be flooded from many IPs.
         */
        RateLimiter::for('password-link', function (Request $request) {
            return [
                Limit::perMinute(5)->by('ip|'.$request->ip()),
                Limit::perHour(5)->by('email|'.Str::lower((string) $request->input('email'))),
            ];
        });

        RateLimiter::for('oauth', function (Request $request) {
            return $request->user()
                ? Limit::perMinute(20)->by('oauth|user|'.$request->user()->id)
                : Limit::perMinute(10)->by('oauth|ip|'.$request->ip());
        });

        /**
         * Used by an agency's clients too. It is looser than `oauth`, because
         * several of them can share an office IP.
         */
        RateLimiter::for('oauth-callback', function (Request $request) {
            return $request->user()
                ? Limit::perMinute(20)->by('oauth|user|'.$request->user()->id)
                : Limit::perMinute(30)->by('oauth-guest|ip|'.$request->ip());
        });

        RateLimiter::for('oauth-import', function (Request $request) {
            return $request->user()
                ? Limit::none()
                : Limit::perMinute(30)->by('oauth-guest|ip|'.$request->ip());
        });

        /**
         * Limited per link, so clients who share an IP don't block each other,
         * with a looser limit per IP.
         */
        RateLimiter::for('connect', function (Request $request) {
            return [
                Limit::perMinute(20)->by('connect|link|'.hash('sha256', (string) $request->route('token'))),
                Limit::perMinute(120)->by('connect|ip|'.$request->ip()),
            ];
        });

        /**
         * Higher than for connecting, because each decision loads the page
         * again.
         */
        RateLimiter::for('approve', function (Request $request) {
            return [
                Limit::perMinute(60)->by('approve|link|'.hash('sha256', (string) $request->route('token'))),
                Limit::perMinute(120)->by('approve|ip|'.$request->ip()),
            ];
        });

        /**
         * The link is the only credential, so the limit is per link, with one
         * per IP on top. Each file takes two requests.
         */
        RateLimiter::for('uploads', function (Request $request) {
            return [
                Limit::perMinute(120)->by('uploads|link|'.hash('sha256', (string) $request->route('session'))),
                Limit::perMinute(300)->by('uploads|ip|'.$request->ip()),
            ];
        });

        /**
         * These requests come from the assistant's servers, so one IP stands
         * for many customers. The allowed redirects in config/mcp.php are what
         * limits who can register.
         */
        RateLimiter::for('mcp-oauth', function (Request $request) {
            return Limit::perMinute(60)->by('mcp-oauth|'.$request->ip());
        });

        /**
         * Every message is a paid call to the AI provider.
         */
        RateLimiter::for('assistant', function (Request $request) {
            return Limit::perMinute(20)->by('assistant|'.$request->user()?->id);
        });

        RateLimiter::for('api', function (Request $request) {
            $token = $request->user()?->currentAccessToken();
            $key = $token?->id ?? $request->user()?->id ?? $request->ip();

            return Limit::perMinute(120)->by('api|'.$key);
        });

        /**
         * Apart from `api`, so an assistant and the scripts that share its key
         * don't use up each other's limit.
         */
        RateLimiter::for('mcp', function (Request $request) {
            $token = $request->user()?->currentAccessToken();
            $key = $token?->id ?? $request->user()?->id ?? $request->ip();

            return Limit::perMinute(120)->by('mcp|'.$key);
        });

        RateLimiter::for('publish', function (Request $request) {
            return Limit::perMinute(30)->by('publish|'.$request->user()->id);
        });

        /**
         * The page checks a large file in several requests, and again after
         * every change.
         */
        RateLimiter::for('csv-import-check', function (Request $request) {
            return Limit::perMinute(120)->by('csv-import-check|'.$request->user()->id);
        });

        RateLimiter::for('link-preview', function (Request $request) {
            return Limit::perMinute(30)->by('link-preview|'.$request->user()->id);
        });

        /**
         * The sender chooses the address, so this prevents using invitations to
         * send spam.
         */
        RateLimiter::for('invite', function (Request $request) {
            return Limit::perMinute(20)->by('invite|'.$request->user()->id);
        });

        RateLimiter::for('invite-resend', function (Request $request) {
            $invitation = $request->route('invitation');
            $key = is_object($invitation) ? $invitation->id : $request->user()->id;

            return Limit::perMinute(3)->by('invite-resend|'.$key);
        });

        Scramble::configure()
            ->routes(fn (Route $route) => Str::startsWith($route->uri, 'api/'))
            /**
             * The landing site shows the API reference. Both arguments are
             * required, because `expose(ui: false)` alone also removes the
             * document.
             */
            ->expose(
                ui: false,
                document: fn (Router $router, $action) => $router->get('docs/api.json', $action)->name('scramble.docs.document'),
            )
            ->withDocumentTransformers(function (OpenApi $openApi) {
                /**
                 * Not read from app.name, because CI exports this with
                 * .env.example.
                 */
                $openApi->info->title = 'Zilfu';

                $openApi->secure(
                    SecurityScheme::http('bearer')
                );
            });
    }

    /**
     * @param  array<string, mixed>  $data  the `data.object` of the webhook payload
     */
    private function handleSubscriptionLive(User $user, array $data): void
    {
        $this->latchTrialStart($user, $data);

        app(ActivateSubscriptionAccess::class)->handle($user);
        app(AdoptSubscriptionPaymentMethod::class)->handle($user, $data['default_payment_method'] ?? null);
    }

    /**
     * Handle the end of a plan, whether it was cancelled or never paid.
     *
     * Cashier has already updated the subscription, so the plan's limits read
     * here are the new ones.
     *
     * @param  array<string, mixed>  $data  the `data.object` of the webhook payload
     */
    private function handleSubscriptionEnded(User $user, array $data): void
    {
        app(AccountParker::class)->park($user);
        app(TeamMembershipManager::class)->suspend($user);

        /**
         * An expired trial has its own email, and no payment failed.
         */
        if (app(FreeTrial::class)->reportEnd($user, $data)) {
            return;
        }

        $this->notifyNonPaymentCancellation($user, $data);
    }

    /**
     * Tell the owner that their subscription ended because it wasn't paid.
     *
     * Runs last, so a failure here can be retried safely. The cache key
     * prevents a second email. Gifted owners keep their access, so they get
     * none.
     *
     * @param  array<string, mixed>  $data  the `data.object` of the webhook payload
     */
    private function notifyNonPaymentCancellation(User $user, array $data): void
    {
        if ($user->hasGiftedPlan() || ! isset($data['id'])) {
            return;
        }

        if (! app(SubscriptionLapse::class)->endedForNonPayment($data)) {
            return;
        }

        if (! Cache::add('subscription-cancelled-mail:'.$data['id'], true, now()->addDays(30))) {
            return;
        }

        $price = $user->subscriptions()->where('stripe_id', $data['id'])->value('stripe_price');
        $plan = Plan::fromStripePrice($price);

        Mail::to($user)->send(new SubscriptionCancelledForNonPayment($user, $plan->isPaid() ? $plan : null));
    }

    /**
     * Record that the trial was used, once a checkout is completed.
     *
     * Doing this earlier would use up the trial of someone who left the
     * checkout.
     *
     * @param  array<string, mixed>  $data  the `data.object` of the webhook payload
     */
    private function latchTrialStart(User $user, array $data): void
    {
        if (! isset($data['trial_end']) || $user->hasUsedTrial()) {
            return;
        }

        $user->forceFill([
            'trial_started_at' => isset($data['trial_start'])
                ? Carbon::createFromTimestamp($data['trial_start'])
                : now(),
        ])->save();
    }

    /**
     * Passport only serves assistants that connect to the MCP server. The API
     * uses Sanctum.
     */
    private function configurePassport(): void
    {
        if ($path = config('passport.key_path')) {
            Passport::loadKeysFrom($path);
        }

        /**
         * Defined here because laravel/mcp only does so from the routes file,
         * which never runs with cached routes.
         */
        Passport::tokensCan([
            'mcp:use' => 'Read and write your posts, accounts, schedule and analytics',
        ]);

        /**
         * Passport has no consent screen, so this one comes from laravel/mcp.
         */
        Passport::authorizationView(function (array $parameters) {
            $assistants = app(ConnectedAssistants::class);
            $returnsTo = $parameters['request']->query('redirect_uri') ?? $parameters['client']->redirect_uris[0] ?? '';

            return response()->view('mcp.authorize', [
                ...$parameters,
                'assistant' => $assistants->name($parameters['client'], $returnsTo),
                'site' => $assistants->site($returnsTo),
            ]);
        });

        /**
         * A stolen access token only works for an hour, while the refresh token
         * keeps an assistant connected. The settings also use the hourly
         * refresh as "last used".
         */
        Passport::tokensExpireIn(now()->addHour());
        Passport::refreshTokensExpireIn(now()->addMonths(6));
    }
}
