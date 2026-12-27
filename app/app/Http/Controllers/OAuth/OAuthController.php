<?php

namespace App\Http\Controllers\OAuth;

use App\Actions\CaptureProductEvent;
use App\Actions\ImportOAuthPages;
use App\Enums\Plan;
use App\Enums\SpacePermission;
use App\Enums\WebhookEvent;
use App\Exceptions\OAuthConnectRefusedException;
use App\Exceptions\OAuthNoPagesGrantedException;
use App\Exceptions\OAuthScopeDeniedException;
use App\Http\Controllers\Controller;
use App\Jobs\SubscribeInstagramWebhooks;
use App\Models\Account;
use App\Models\ConnectLink;
use App\Models\Space;
use App\Services\AccountQuota;
use App\Services\Analytics\Metrics\MetricHealthRecorder;
use App\Services\AvatarUploader;
use App\Services\OAuth\AccountScopes;
use App\Services\OAuth\ConnectContext;
use App\Services\OAuth\OAuthManager;
use App\Services\OAuth\OAuthState;
use App\Services\WebhookDispatcher;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class OAuthController extends Controller
{
    public function redirect(Request $request, OAuthManager $manager, AccountQuota $quota): RedirectResponse
    {
        /**
         * Limited because it is part of the state, which X caps at 500
         * characters.
         */
        $request->validate([
            'social' => 'required|string|in:'.implode(',', $manager->supported()),
            'redirect_to' => 'nullable|string|max:64',
            'reconnect' => 'nullable|integer',
        ]);

        $user = $request->user();
        $space = $request->attributes->get('space');
        $social = $request->input('social');

        if (! $space->hasPermission($user, SpacePermission::ManageAccounts)) {
            $this->recordConnectFailure($social, 'redirect', 'no_permission');

            return redirect()->route('posts')
                ->with('error', 'You do not have permission to connect accounts in this workspace.');
        }

        /**
         * A platform without OAuth keys, or switched off in the backoffice, is
         * off for connects and reconnects alike.
         */
        if (! $manager->isEnabled($social, $space->user)) {
            $this->recordConnectFailure($social, 'redirect', 'not_enabled');

            return redirect()->route('settings.accounts')
                ->with('oauth_error', $this->platformName($social).' is not available yet.');
        }

        /**
         * The provider authorizes whoever is signed in there, so remember which
         * account to expect. An unknown id becomes a normal connection.
         */
        $reconnectSid = $request->filled('reconnect')
            ? $space->accounts()
                ->where('social', $social)
                ->find($request->integer('reconnect'))
                ?->sid
            : null;

        $quotaUser = $space->isOwnedBy($user) ? $user : $space->user;
        $isOwnerActing = $quotaUser->is($user);

        /**
         * Resolved before the quota check, because a reconnect takes no new
         * slot.
         */
        if ($reconnectSid === null && $quota->requiresUpgradeToConnect($quotaUser)) {
            $plan = $quota->currentPlan($quotaUser);
            $limit = $plan->isPaid()
                ? "the {$plan->label()} plan limit of {$plan->accountLimit()} connected accounts"
                : "the free limit of {$plan->accountLimit()} connected accounts";

            /**
             * Only the owner can upgrade, so a member is told to ask them.
             */
            $message = match (true) {
                $plan === Plan::None && $isOwnerActing => 'Choose a plan to connect accounts.',
                $plan === Plan::None => 'The workspace owner has no plan. Ask them to choose one to connect accounts.',
                $isOwnerActing => "You've reached {$limit}. Upgrade to connect more.",
                default => "The workspace owner has reached {$limit}. Ask them to upgrade to connect more.",
            };

            $this->recordConnectFailure($social, 'redirect', 'quota_exceeded');

            return redirect()->route('settings.subscription')->with('error', $message);
        }

        $state = OAuthState::encode($social, $space->id, $user->id, $request->input('redirect_to'), null, $reconnectSid);

        try {
            return redirect()->away($manager->driver($social)->getAuthUrl($state));
        } catch (OAuthConnectRefusedException $e) {
            $this->recordConnectFailure($social, 'redirect', 'driver_refused');

            return redirect()->route('settings.accounts')->with('oauth_error', $e->getMessage());
        }
    }

    public function callback(Request $request, OAuthManager $manager, AvatarUploader $avatarUploader, AccountQuota $quota, CaptureProductEvent $events): RedirectResponse
    {
        /**
         * Cast, because a provider can return an empty state, which Laravel
         * turns into null.
         */
        $rawState = (string) $request->input('state');

        try {
            $stateData = OAuthState::decode($rawState);
        } catch (\InvalidArgumentException) {
            $this->recordConnectFailure(null, 'callback', 'invalid_state', [
                'error' => $request->input('error'),
                'error_description' => $request->input('error_description'),
            ]);

            /**
             * With a provider error, an unreadable state means the
             * authorization was refused.
             */
            $message = $request->filled('error')
                ? 'Connection was cancelled or not authorized.'
                : 'Invalid OAuth state.';

            /**
             * Take a signed-in visitor for a member and anyone else for a
             * client.
             */
            return $request->user() !== null
                ? redirect()->route('settings.accounts')->with('oauth_error', $message)
                : redirect()->route('connect.done')->with('connect_error', $message);
        }

        $stateData['state'] = $rawState;
        $stateData['iss'] = $request->input('iss');

        $social = $stateData['social'];

        $context = $this->resolveContext($request, $stateData);

        if ($context instanceof RedirectResponse) {
            return $context;
        }

        $space = $context->space;

        /**
         * A reconnect takes no slot. The id must still match an account here,
         * and reconnectMismatch() refuses any other profile.
         */
        $isReconnect = $stateData['reconnect_sid'] !== null && $space->accounts()
            ->where('social', $social)
            ->where('sid', $stateData['reconnect_sid'])
            ->exists();

        /**
         * The platform may have been switched off in the meantime.
         */
        if (! $manager->isEnabled($social, $space->user)) {
            $this->recordConnectFailure($social, 'callback', 'not_enabled');

            return $context->fail($this->platformName($social).' is not available yet.');
        }

        $quotaUser = $space->user;

        /**
         * A client may be sharing an existing account again, so their quota is
         * checked once the provider says which one it is.
         */
        $guestOverQuota = fn (string $sid): bool => $context->isGuest()
            && ! $isReconnect
            && ! $space->accounts()->where('social', $social)->where('sid', $sid)->exists()
            && $quota->requiresUpgradeToConnect($quotaUser);

        if (! $isReconnect && ! $context->isGuest() && $quota->requiresUpgradeToConnect($quotaUser)) {
            $this->recordConnectFailure($social, 'callback', 'quota_exceeded');

            /**
             * The plan filled up in the meantime. The owner can upgrade, while
             * a member is told to ask them.
             */
            $isOwnerActing = $quotaUser->is($context->member);

            $message = $isOwnerActing
                ? 'Workspace is at capacity. Upgrade to connect more.'
                : 'Workspace is at capacity. Ask the owner to upgrade to connect more.';

            return $context->fail($message);
        }

        if (! $request->filled('code')) {
            $this->recordConnectFailure($social, 'callback', 'cancelled', [
                'error' => $request->input('error'),
                'error_reason' => $request->input('error_reason'),
                'error_description' => $request->input('error_description'),
            ]);

            return $context->fail('Connection was cancelled or not authorized.');
        }

        /**
         * The provider only accepts a code once, so ignore a callback that is
         * requested again.
         *
         * Everything checked above can still be retried, because it doesn't use
         * the code.
         */
        $spentCode = 'oauth_code:'.hash('sha256', $social.':'.$request->input('code', ''));

        if (! Cache::add($spentCode, true, now()->addMinutes(10))) {
            $this->recordConnectFailure($social, 'callback', 'code_replayed');

            /**
             * No message, because this request can't tell how the first one
             * ended.
             */
            return $context->landing();
        }

        try {
            $driver = $manager->driver($social);
            $tokens = $driver->exchange($request->input('code', ''), $stateData);
            $profile = $driver->getUserProfile($tokens['access_token']);
        } catch (OAuthScopeDeniedException $e) {
            $this->recordConnectFailure($social, 'callback', 'scope_denied', [
                'missing' => $e->missingScopes,
            ]);

            return $context->fail($this->scopeDenialMessage($social, $e->missingScopes));
        } catch (OAuthConnectRefusedException $e) {
            /**
             * The driver wrote this message for the user.
             */
            $this->recordConnectFailure($social, 'callback', 'driver_refused');

            return $context->fail($e->getMessage());
        } catch (OAuthNoPagesGrantedException) {
            $this->recordConnectFailure($social, 'callback', 'no_pages_granted');

            $platform = $this->platformName($social);

            return $context->fail([
                'title' => "No {$platform} Pages were shared with Zilfu.",
                'description' => "Reconnect and tick every {$platform} Page you want to manage.",
            ]);
        } catch (\Throwable $e) {
            $response = $e instanceof RequestException ? $e->response->body() : null;

            Log::error('OAuth callback failed', [
                'social' => $social,
                'message' => $e->getMessage(),
                'response' => $response,
            ]);

            \Sentry\withScope(function (\Sentry\State\Scope $scope) use ($e, $social, $response): void {
                $scope->setTag('oauth.social', $social);
                $scope->setContext('oauth', [
                    'social' => $social,
                    'response' => $response,
                ]);

                \Sentry\captureException($e);
            });

            return $context->fail('Failed to connect account.');
        }

        if (isset($tokens['pages'])) {
            $authorizedSids = collect($tokens['pages'])->pluck('id')->all();

            if ($reboundSid = $this->rebindLinkedInPersonForAppMigration($space, $social, $stateData, $tokens['pages'])) {
                /**
                 * The row now has the new id, so expect that one from here on.
                 */
                $stateData['reconnect_sid'] = $reboundSid;
            }

            if ($mismatch = $this->reconnectMismatch($context, $social, $stateData, $authorizedSids)) {
                return $mismatch;
            }

            $onlySid = count($tokens['pages']) === 1 ? $tokens['pages'][0]['id'] : null;

            if ($onlySid !== null) {
                if ($guestOverQuota($onlySid)) {
                    $this->recordConnectFailure($social, 'callback', 'quota_exceeded');

                    return $context->fail(ConnectLinkController::fullMessage($space));
                }

                if (Account::isConnectedElsewhere($onlySid, $social, $space->id)) {
                    $this->recordConnectFailure($social, 'callback', 'connected_elsewhere');

                    return $context->fail('This account is already connected to another workspace. Disconnect it there before connecting it here.');
                }

                $imported = app(ImportOAuthPages::class)->handle($request, $context, $social, $tokens['pages'], [$onlySid]);

                ConnectLinkController::notifyUse($context, $imported);

                return $context->succeed('Account connected successfully.', $stateData['redirect_to'] ?? null, $imported);
            }

            $importToken = Str::random(40);

            Cache::put("oauth_import:{$importToken}", [
                'user_id' => $context->member?->id,
                'link_id' => $context->link?->id,
                'space_id' => $space->id,
                'social' => $social,
                'pages' => $tokens['pages'],
                'redirect_to' => $stateData['redirect_to'] ?? null,
            ], now()->addMinutes(10));

            return redirect()->route('oauth.import.show', $importToken);
        }

        if ($mismatch = $this->reconnectMismatch($context, $social, $stateData, [$profile['id']], $profile['username'])) {
            return $mismatch;
        }

        if ($guestOverQuota($profile['id'])) {
            $this->recordConnectFailure($social, 'callback', 'quota_exceeded');

            return $context->fail(ConnectLinkController::fullMessage($space));
        }

        if (Account::isConnectedElsewhere($profile['id'], $social, $space->id)) {
            $this->recordConnectFailure($social, 'callback', 'connected_elsewhere');

            return $context->fail('This account is already connected to another workspace. Disconnect it there before connecting it here.');
        }

        $avatar = $avatarUploader->upload($profile['avatar_url']);

        $hadAccounts = $space->user->accounts()->exists();

        $accountValues = [
            /**
             * A YouTube channel without a handle has its id as username, so
             * show its name instead.
             */
            'display_name' => $profile['display_name'] ?? $profile['username'],
            'handler' => $profile['username'],
            'avatar' => $avatar,
            'session' => $manager->encodeSession($tokens),
            'is_active' => true,
            'disconnected_at' => null,
            'client_connected_at' => $context->isGuest() ? now() : null,
        ];

        $account = $space->accounts()->updateOrCreate(
            ['sid' => $profile['id'], 'social' => $social],
            $accountValues,
        );

        /**
         * The recorded failures belong to the token this connection just
         * replaced.
         */
        app(MetricHealthRecorder::class)->reset($account);

        /**
         * The same goes for the refused scopes. Platforms that report nothing
         * leave the account Unknown.
         */
        $scopes = app(AccountScopes::class);
        $scopes->reset($account);
        $scopes->recordGranted($account, $tokens['granted_scopes'] ?? null);

        if ($account->social === 'instagram') {
            SubscribeInstagramWebhooks::dispatch($account);
        }

        app(WebhookDispatcher::class)->dispatch(WebhookEvent::AccountConnected, $space, [
            'account_id' => $account->id,
            'social' => $account->social,
            'display_name' => $account->display_name,
        ]);

        if (! $context->isGuest()) {
            $events->handle($request, 'account_connected', [
                'social' => $account->social,
                'first' => ! $hadAccounts && $account->wasRecentlyCreated,
            ]);
        }

        ConnectLinkController::notifyUse($context, [$account]);

        return $context->succeed('Account connected successfully.', $stateData['redirect_to'] ?? null, [$account]);
    }

    /**
     * Get who this callback is for, or the response that refuses it.
     *
     * A member needs the session that started the connection. A client needs a
     * link that still works and belongs to the space.
     *
     * @param  array{social: string, space_id: int, user_id: int|null, link_id: int|null}  $stateData
     */
    private function resolveContext(Request $request, array $stateData): ConnectContext|RedirectResponse
    {
        $social = $stateData['social'];

        if ($stateData['link_id'] !== null) {
            $link = ConnectLink::with(['space.user', 'creator'])->find($stateData['link_id']);

            if (! $link || $link->space_id !== $stateData['space_id'] || ! $link->isUsable()) {
                $this->recordConnectFailure($social, 'callback', 'link_unusable');

                return redirect()->route('connect.done')
                    ->with('connect_error', 'This link has expired. Ask for a new one.');
            }

            return ConnectContext::link($link);
        }

        $user = $request->user();

        if (! $user) {
            return redirect()->guest(route('login'));
        }

        if ($stateData['user_id'] !== $user->id) {
            $this->recordConnectFailure($social, 'callback', 'session_mismatch');

            return redirect()->route('settings.accounts')->with('oauth_error', 'Session mismatch.');
        }

        $space = Space::find($stateData['space_id']);

        if (! $space || ! $space->isAccessibleBy($user)) {
            $this->recordConnectFailure($social, 'callback', 'space_not_found');

            return redirect()->route('settings.accounts')->with('oauth_error', 'Space not found.');
        }

        if (! $space->hasPermission($user, SpacePermission::ManageAccounts)) {
            $this->recordConnectFailure($social, 'callback', 'no_permission');

            return redirect()->route('posts')
                ->with('error', 'You do not have permission to connect accounts in this workspace.');
        }

        return ConnectContext::member($space, $user);
    }

    /**
     * Give a disconnected LinkedIn profile its new id after switching to
     * another developer app.
     *
     * LinkedIn's person ids differ per app, so the exact match would fail. This
     * needs the migration flag, a disconnected row and the same display name.
     *
     * @param  array{reconnect_sid: string|null}  $stateData
     * @param  array<int, array<string, mixed>>  $pages
     */
    private function rebindLinkedInPersonForAppMigration(Space $space, string $social, array $stateData, array $pages): ?string
    {
        if ($social !== 'linkedin' || ! config('services.linkedin.app_migration_mode')) {
            return null;
        }

        $oldSid = $stateData['reconnect_sid'] ?? null;

        if (! is_string($oldSid) || ! str_starts_with($oldSid, 'urn:li:person:')) {
            return null;
        }

        $account = $space->accounts()
            ->where('social', 'linkedin')
            ->where('sid', $oldSid)
            ->whereNotNull('disconnected_at')
            ->first();

        if (! $account) {
            return null;
        }

        $personPages = collect($pages)
            ->filter(fn ($page): bool => is_array($page)
                && is_string($page['id'] ?? null)
                && str_starts_with($page['id'], 'urn:li:person:'))
            ->values();

        if ($personPages->count() !== 1) {
            return null;
        }

        $person = $personPages->first();
        $newSid = $person['id'];

        if ($newSid === $oldSid || ! $this->sameLinkedInDisplayName($account, $person['name'] ?? null)) {
            return null;
        }

        $alreadyInSpace = $space->accounts()
            ->where('social', 'linkedin')
            ->where('sid', $newSid)
            ->where('id', '!=', $account->id)
            ->exists();

        if ($alreadyInSpace || Account::isConnectedElsewhere($newSid, 'linkedin', $space->id)) {
            return null;
        }

        $account->update(['sid' => $newSid]);

        Log::info('LinkedIn personal account rebound for developer app migration', [
            'account_id' => $account->id,
            'space_id' => $space->id,
            'old_sid' => $oldSid,
            'new_sid' => $newSid,
        ]);

        return $newSid;
    }

    private function sameLinkedInDisplayName(Account $account, mixed $authorizedName): bool
    {
        if (! is_string($authorizedName) || trim($authorizedName) === '') {
            return false;
        }

        $normalize = fn (string $name): string => Str::lower(Str::squish($name));
        $authorized = $normalize($authorizedName);

        return collect([$account->display_name, $account->handler])
            ->filter(fn ($name): bool => is_string($name) && trim($name) !== '')
            ->map($normalize)
            ->contains($authorized);
    }

    /**
     * Refuse a reconnect that authorized a different profile.
     *
     * It would otherwise add a second account and leave the broken one as it
     * was. For page-based platforms it could also disconnect every other page.
     *
     * @param  array{reconnect_sid: string|null}  $stateData
     * @param  list<string>  $authorizedSids
     */
    private function reconnectMismatch(ConnectContext $context, string $social, array $stateData, array $authorizedSids, ?string $authorizedName = null): ?RedirectResponse
    {
        $space = $context->space;
        $expectedSid = $stateData['reconnect_sid'] ?? null;

        if ($expectedSid === null || in_array($expectedSid, $authorizedSids, true)) {
            return null;
        }

        $expected = $space->accounts()
            ->where('social', $social)
            ->where('sid', $expectedSid)
            ->first();

        if (! $expected) {
            return null;
        }

        $this->recordConnectFailure($social, 'callback', 'reconnect_mismatch', [
            'expected_sid' => $expectedSid,
            'authorized_sids' => $authorizedSids,
        ]);

        $platform = $this->platformName($social);
        $authorized = $authorizedName ? "@{$authorizedName}" : 'a different account';

        return $context->fail([
            'title' => "That was {$authorized}, not @{$expected->handler}.",
            'description' => "You were reconnecting @{$expected->handler}, but {$platform} authorized {$authorized}. Switch accounts on {$platform} and try again.",
        ]);
    }

    /**
     * Log every failed connection with the step and the reason, because it
     * leaves no other trace.
     *
     * @param  array<string, mixed>  $context
     */
    private function recordConnectFailure(?string $social, string $step, string $reason, array $context = []): void
    {
        Log::warning('OAuth connect failed', [
            'social' => $social,
            'step' => $step,
            'reason' => $reason,
            ...$context,
        ]);
    }

    /**
     * Name the declined permissions, because the consent screen remembers the
     * user's earlier choice.
     *
     * @param  list<string>  $missingScopes
     * @return array{title: string, description: string}
     */
    private function scopeDenialMessage(string $social, array $missingScopes): array
    {
        /** @var array<string, string> $scopeLabels */
        $scopeLabels = config('oauth.scope_labels', []);

        $labels = collect($missingScopes)
            ->map(fn (string $scope): string => $scopeLabels[$scope] ?? $scope)
            ->unique()
            ->implode(', ');

        $platform = $this->platformName($social);
        $permission = str('permission')->plural(count($missingScopes));

        return [
            'title' => "{$platform} didn't grant every permission Zilfu needs.",
            'description' => "Missing {$permission}: {$labels}. Reconnect and keep every permission checked on the {$platform} screen.",
        ];
    }

    private function platformName(string $social): string
    {
        /** @var array<string, string> $names */
        $names = config('oauth.platform_names', []);

        return $names[$social] ?? ucfirst($social);
    }
}
