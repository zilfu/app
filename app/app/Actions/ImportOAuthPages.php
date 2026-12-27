<?php

namespace App\Actions;

use App\Enums\WebhookEvent;
use App\Jobs\SubscribeFacebookWebhooks;
use App\Models\Account;
use App\Services\Analytics\Metrics\MetricHealthRecorder;
use App\Services\AvatarUploader;
use App\Services\OAuth\AccountScopes;
use App\Services\OAuth\ConnectContext;
use App\Services\OAuth\Drivers\GoogleBusinessDriver;
use App\Services\WebhookDispatcher;
use Illuminate\Http\Request;

/**
 * Imports the selected pages into a space as accounts.
 *
 * For a member's own login, accounts missing from the returned pages are
 * disconnected.
 */
class ImportOAuthPages
{
    public function __construct(
        private AvatarUploader $avatarUploader,
        private WebhookDispatcher $dispatcher,
        private CaptureProductEvent $events,
        private MetricHealthRecorder $health,
        private AccountScopes $scopes,
    ) {}

    /**
     * @param  array<int, array<string, mixed>>  $pages
     * @param  array<int, string>  $selectedSids
     * @return list<Account> the accounts written
     */
    public function handle(Request $request, ConnectContext $context, string $social, array $pages, array $selectedSids): array
    {
        $space = $context->space;

        $pages = collect($pages);
        $pageIds = $pages->pluck('id')->all();
        $selected = array_values(array_intersect($selectedSids, $pageIds));

        $unavailable = Account::sidsConnectedElsewhere($pageIds, $social, $space->id);
        $selected = array_values(array_diff($selected, $unavailable));

        $hadAccounts = $space->user->accounts()->exists();
        $imported = [];

        foreach ($pages as $page) {
            if (! in_array($page['id'], $selected, true)) {
                continue;
            }

            $avatar = $this->avatarUploader->upload($page['picture'] ?? null);

            $account = $space->accounts()->updateOrCreate(
                [
                    'sid' => $page['id'],
                    'social' => $social,
                ],
                [
                    'display_name' => $page['name'],
                    'handler' => $page['name'],
                    'avatar' => $avatar,
                    'session' => json_encode(array_filter([
                        // Anything else the driver needs later.
                        ...($page['session'] ?? []),
                        'access_token' => $page['access_token'] ?? null,
                        'expires_at' => isset($page['expires_in'])
                            ? now()->addSeconds($page['expires_in'])->toIso8601String()
                            : null,
                        'refresh_token' => $page['refresh_token'] ?? null,
                    ])),
                    'is_active' => true,
                    'disconnected_at' => null,
                    'client_connected_at' => $context->isGuest() ? now() : null,
                ],
            );

            /**
             * The recorded failures belong to the token this import just
             * replaced.
             */
            $this->health->reset($account);

            /**
             * Users can withhold a permission from a single Page, so the grants
             * can differ between Pages of one login.
             */
            $this->scopes->reset($account);
            $this->scopes->recordGranted(
                $account,
                $page['granted_scopes'] ?? null,
                $page['missing_scopes'] ?? [],
            );

            if ($account->social === 'facebook') {
                SubscribeFacebookWebhooks::dispatch($account);
            }

            $this->dispatcher->dispatch(WebhookEvent::AccountConnected, $space, [
                'account_id' => $account->id,
                'social' => $account->social,
                'display_name' => $account->display_name,
            ]);

            // A client on a connect link isn't tracked, even when signed in to
            // Zilfu.
            if (! $context->isGuest()) {
                $this->events->handle($request, 'account_connected', [
                    'social' => $account->social,
                    'first' => ! $hadAccounts && $account->wasRecentlyCreated,
                ]);
            }

            if ($account->wasRecentlyCreated) {
                $hadAccounts = true;
            }

            $imported[] = $account;
        }

        /**
         * A member's login returns every page it can reach, so a missing one
         * lost access. A client's login only returns their own.
         */
        if (! $context->isGuest()) {
            $missing = $space->accounts()
                ->where('social', $social)
                ->whereNotIn('sid', $pageIds)
                ->whereNull('disconnected_at')
                // A client's account was never reachable through this login.
                ->whereNull('client_connected_at');

            /**
             * People often have several Google accounts, so one login says
             * nothing about the profiles of another.
             */
            if ($social === 'google_business') {
                $login = $pages->first()['session']['login'] ?? null;

                $missing->whereKey($missing->get()
                    ->filter(fn (Account $account): bool => GoogleBusinessDriver::login($account) === $login)
                    ->modelKeys());
            }

            $missing->update(['disconnected_at' => now()]);
        }

        return $imported;
    }
}
