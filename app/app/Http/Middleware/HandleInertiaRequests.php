<?php

namespace App\Http\Middleware;

use App\Enums\AccountCapability;
use App\Enums\InboxCommentStatus;
use App\Enums\OrganizationRole;
use App\Enums\Plan;
use App\Enums\PostStatus;
use App\Enums\SpacePermission;
use App\Features\AssistantChat;
use App\Models\Account;
use App\Models\InboxComment;
use App\Models\OrganizationMember;
use App\Models\PostReview;
use App\Models\Space;
use App\Models\User;
use App\Services\AccountQuota;
use App\Services\ConnectedAssistants;
use App\Services\FreeTrial;
use App\Services\Media\MediaLimits;
use App\Services\OAuth\AccountScopes;
use App\Services\OAuth\OAuthManager;
use App\Services\PlatformStatus;
use App\Services\PostQuota;
use App\Support\Branding;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Inertia\Middleware;
use Laravel\Pennant\Feature;

class HandleInertiaRequests extends Middleware
{
    /**
     * @var string
     */
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'auth' => [
                'user' => $request->user() ? array_merge(
                    $request->user()->toArray(),
                    [
                        'is_admin' => $request->user()->isAdmin(),
                    ]
                ) : null,
                'spaces' => function () use ($request) {
                    $user = $request->user();

                    if (! $user) {
                        return null;
                    }

                    /**
                     * The spaces can span several organizations, which the
                     * switcher has to tell apart.
                     */
                    $spaces = $user->accessibleSpaces()->with('organization:id,user_id,name,timezone')->get();

                    /**
                     * Permissions are held per organization, so the user's
                     * memberships are read once for all spaces.
                     */
                    $memberOrganizationIds = $spaces
                        ->where('user_id', '!=', $user->id)
                        ->pluck('organization_id')
                        ->filter()
                        ->unique()
                        ->all();

                    $membershipByOrganization = $memberOrganizationIds === []
                        ? collect()
                        : OrganizationMember::query()
                            ->where('user_id', $user->id)
                            ->whereNull('quota_suspended_at')
                            ->whereIn('organization_id', $memberOrganizationIds)
                            ->get()
                            ->mapWithKeys(fn (OrganizationMember $member): array => [
                                $member->organization_id => [
                                    'role' => $member->role(),
                                    'permissions' => array_column($member->effectivePermissions(), 'value'),
                                ],
                            ]);

                    return $spaces->map(function ($space) use ($user, $membershipByOrganization) {
                        $isOwner = $space->user_id === $user->id || $space->organization?->user_id === $user->id;
                        $permissions = $isOwner
                            ? SpacePermission::values()
                            : ($membershipByOrganization[$space->organization_id]['permissions'] ?? []);
                        $role = $isOwner
                            ? OrganizationRole::Owner
                            : ($membershipByOrganization[$space->organization_id]['role'] ?? null);

                        return array_merge(
                            $space->only(['id', 'name', 'timezone', 'user_id', 'created_at', 'updated_at']),
                            [
                                'is_owner' => $isOwner,
                                'role' => $role?->value,
                                'permissions' => $permissions,
                                'organization_id' => $space->organization_id,
                                'organization_name' => $space->organization?->name,
                            ]
                        );
                    })->values();
                },
                /**
                 * Suspended organizations are shown as disabled in the
                 * switcher. They stay out of `spaces`, which decides what the
                 * user can access.
                 */
                'paused_organizations' => function () use ($request): array {
                    $user = $request->user();

                    if (! $user) {
                        return [];
                    }

                    return OrganizationMember::query()
                        ->where('user_id', $user->id)
                        ->whereNotNull('quota_suspended_at')
                        ->with([
                            'spaces:id',
                            'organization:id,name',
                            'organization.spaces' => fn ($query) => $query
                                ->orderBy('name')
                                ->select(['id', 'organization_id', 'name']),
                        ])
                        ->get()
                        ->filter(fn (OrganizationMember $membership): bool => $membership->organization !== null)
                        ->sortBy(fn (OrganizationMember $membership): string => $membership->organization->name)
                        ->map(fn (OrganizationMember $membership): array => [
                            'id' => $membership->organization_id,
                            'name' => $membership->organization->name,
                            'spaces' => $membership->organization->spaces
                                ->filter(fn (Space $space): bool => $membership->reaches($space))
                                ->map(fn ($space): array => $space->only(['id', 'name']))
                                ->values(),
                        ])
                        ->values()
                        ->all();
                },
            ],
            'flash' => [
                'new_token' => $request->session()->get('new_token'),
                'new_space_id' => $request->session()->get('new_space_id'),
                'oauth_success' => $request->session()->get('oauth_success'),
                'oauth_error' => $request->session()->get('oauth_error'),
                'success' => $request->session()->get('success'),
                'error' => $request->session()->get('error'),
                'new_webhook_secret' => $request->session()->get('new_webhook_secret'),
                'ph_events' => $request->session()->get('ph_events'),
            ],
            'current_space_id' => function () use ($request): ?int {
                $user = $request->user();

                if (! $user) {
                    return null;
                }

                $resolved = $request->attributes->get('space');
                if ($resolved !== null) {
                    return $resolved->id;
                }

                $cookieId = $request->cookie('space_id');
                if ($cookieId && $user->accessibleSpaces()->whereKey($cookieId)->exists()) {
                    return (int) $cookieId;
                }

                return $user->accessibleSpaces()->value('id');
            },
            /**
             * The current space's organization, for everyone in it.
             *
             * It always uses the organization's own logo, not the space's. A
             * page prop with this name would replace it, so never use
             * `organization` for anything else.
             */
            'organization' => function () use ($request): ?array {
                $space = $request->attributes->get('space');
                $organization = $space?->organization;
                $user = $request->user();

                if ($organization === null || $user === null) {
                    return null;
                }

                /**
                 * The owner comes first, because the avatars only show the
                 * first few people. Every member receives this, so it holds
                 * names but no email addresses.
                 *
                 * Only people who reach this space are listed, so a client
                 * limited to one doesn't learn about the others.
                 */
                $people = User::query()
                    ->where('id', $organization->user_id)
                    ->orWhereIn('id', OrganizationMember::query()
                        ->where('organization_id', $organization->id)
                        ->whereNull('quota_suspended_at')
                        ->where(fn (Builder $query) => OrganizationMember::whereReaches($query, $space->id))
                        ->select('user_id'))
                    ->get(['id', 'name'])
                    ->sortByDesc(fn (User $person): bool => $person->id === $organization->user_id)
                    ->map(fn (User $person): array => ['id' => $person->id, 'name' => $person->name])
                    ->values();

                return [
                    'id' => $organization->id,
                    'name' => $organization->name,
                    'logo_url' => Branding::urlFor($organization->branding['logo'] ?? null),
                    'people' => $people,
                    'space_count' => $organization->spaces()->accessibleBy($user)->count(),
                ];
            },
            /**
             * The accounts listed in the sidebar.
             *
             * This doesn't use AccountResource, which would check every
             * account's scopes again.
             */
            'sidebar_accounts' => function () use ($request): array {
                $space = $request->attributes->get('space');

                if ($space === null) {
                    return [];
                }

                return $space->accounts()
                    ->orderBy('display_name')
                    ->get([
                        'id',
                        'sid',
                        'social',
                        'display_name',
                        'handler',
                        'avatar',
                        'is_active',
                        'quota_parked_at',
                        'disconnected_at',
                    ])
                    ->map(fn (Account $account): array => [
                        'id' => $account->id,
                        'social' => $account->social,
                        'display_name' => $account->display_name,
                        'handler' => $account->handler,
                        'avatar' => $account->avatar,
                        'is_active' => $account->is_active,
                        'quota_parked_at' => $account->quota_parked_at?->toIso8601String(),
                        'disconnected_at' => $account->disconnected_at?->toIso8601String(),
                        'profile_url' => $account->profile_url,
                    ])
                    ->all();
            },
            'account_alerts' => fn (): array => $this->accountAlerts($request->attributes->get('space')),
            'platform_incidents' => fn (): array => app(PlatformStatus::class)
                ->incidentsFor($request->attributes->get('space')),
            'inbox_unanswered' => fn (): int => $this->unansweredComments(
                $request->attributes->get('space'),
                $request->user(),
            ),
            'approval_waiting' => fn (): int => (int) ($request->attributes->get('space')?->id
                ? PostReview::query()
                    ->where('space_id', $request->attributes->get('space')->id)
                    ->whereNull('decision')
                    ->count()
                : 0),
            'failed_posts' => fn (): bool => (bool) $request->attributes->get('space')
                ?->accounts()
                ->whereHas('posts', fn ($query) => $query->where('status', PostStatus::Error))
                ->exists(),
            'features' => fn (): array => [
                'assistant' => $request->user() !== null && Feature::for($request->user())->active(AssistantChat::class),
            ],
            /**
             * The connected assistants, for their logos in the sidebar. An
             * assistant on two computers is listed once.
             */
            'connected_assistants' => fn (): array => $request->user() !== null
                ? collect(app(ConnectedAssistants::class)->for($request->user()))->pluck('name')->unique()->values()->all()
                : [],
            'self_hosted' => (bool) config('app.self_hosted'),
            'impersonating' => $request->session()->has('impersonate_admin_id'),
            /**
             * The free trial offer, for owners who can start it.
             */
            'trial_offer' => fn (): ?array => $this->trialOffer($request->user()),
            /**
             * The plan picker, for owners without a plan and trialists who
             * upgrade. Null while the trial offer shows.
             */
            'plan_picker' => fn (): ?array => $this->planPicker($request->user()),
            /**
             * Whether to show the product tour, which each user sees once.
             */
            'product_tour' => fn (): bool => (bool) $request->user()?->needsProductTour(),
            /**
             * Turns on the dev command menu (⌘K), whose actions only work
             * locally.
             */
            'dev_tools' => fn (): bool => app()->environment('local'),
            /**
             * The platforms that have OAuth keys and are on for the space's
             * owner, so the app offers exactly what OAuthController accepts.
             */
            'connect_socials' => fn (): array => app(OAuthManager::class)->enabled(
                $request->attributes->get('space')?->user ?? $request->user(),
            ),
            'media' => [
                'transform' => (bool) config('media.transform.enabled'),
                'host' => config('filesystems.disks.'.config('filesystems.media').'.url'),
                /**
                 * The limits the server enforces, for the composer.
                 */
                'limits' => app(MediaLimits::class)->toArray(),
            ],
            /**
             * The plan and usage of the space's owner, whoever is looking,
             * because every limit is enforced against the owner.
             */
            'quota' => function () use ($request) {
                $user = $request->user();

                if (! $user) {
                    return null;
                }

                $owner = $request->attributes->get('space')?->user ?? $user;

                $quota = app(AccountQuota::class);
                $postQuota = app(PostQuota::class);
                $plan = $quota->currentPlan($owner);
                $subscription = $owner->subscription('default');
                $accountsUsed = $quota->accountsUsed($owner);

                return [
                    'subscribed' => $owner->onPaidPlan(),
                    'is_gifted' => $owner->hasGiftedPlan(),
                    'plan' => $plan->value,
                    'plan_label' => $plan->label(),
                    'accounts_used' => $accountsUsed,
                    'max_connectable_accounts' => $quota->maxConnectableAccounts($owner),
                    'posts_used_this_month' => $postQuota->postsUsedThisMonth($owner),
                    'monthly_post_limit' => $postQuota->monthlyLimit($owner),
                    /**
                     * The banners need the trial and payment state on every
                     * page.
                     *
                     * A member sees the owner's state, so the banners must
                     * check ownership before they link to billing.
                     */
                    'on_trial' => $subscription?->onTrial() ?? false,
                    /**
                     * A card no longer extends a trial that was cancelled.
                     */
                    'trial_ends_at' => $subscription?->onTrial() && ! $subscription->onGracePeriod()
                        ? $subscription->trial_ends_at?->toIso8601String()
                        : null,
                    'has_payment_method' => $owner->hasDefaultPaymentMethod(),
                    'past_due' => $subscription?->pastDue() ?? false,
                ];
            },
        ];
    }

    /**
     * @return array{days: int, plan: array<string, mixed>}|null
     */
    private function trialOffer(?User $user): ?array
    {
        return once(function () use ($user): ?array {
            if ($user === null || app(AccountQuota::class)->mayUseApp($user) || ! app(FreeTrial::class)->offerable($user)) {
                return null;
            }

            return [
                'days' => FreeTrial::DAYS,
                'plan' => collect(Plan::catalog())->firstWhere('key', Plan::Pro->value),
            ];
        });
    }

    /**
     * @return array{required: bool, trial_ended: bool, plans: list<array<string, mixed>>, stripe_key: ?string}|null
     */
    private function planPicker(?User $user): ?array
    {
        if ($user === null || $this->trialOffer($user) !== null) {
            return null;
        }

        $upgrading = $user->subscription('default')?->onTrial() ?? false;

        if (! $upgrading && app(AccountQuota::class)->mayUseApp($user)) {
            return null;
        }

        return [
            'required' => ! $upgrading,
            'trial_ended' => ! $upgrading && app(FreeTrial::class)->endedWithoutConverting($user),
            'plans' => array_values(array_filter(Plan::catalog(), fn (array $plan): bool => Plan::from($plan['key'])->isPaid())),
            'stripe_key' => config('cashier.key'),
        ];
    }

    /**
     * Count the conversations waiting for a reply, with the same query as the
     * inbox's "Needs reply" tab.
     */
    private function unansweredComments(?Space $space, ?User $user): int
    {
        if ($space === null || $user === null || ! $space->hasPermission($user, SpacePermission::EditPosts)) {
            return 0;
        }

        return InboxComment::query()
            ->whereIn('account_id', $space->accounts()->select('accounts.id'))
            ->conversationLeads()
            ->where('status', InboxCommentStatus::Open)
            ->count();
    }

    /**
     * Get the accounts that need attention.
     *
     * Returns ids rather than counts, because one account can have several
     * problems.
     *
     * @return array{disconnected: list<string>, degraded: list<string>}
     */
    private function accountAlerts(?Space $space): array
    {
        if ($space === null) {
            return ['disconnected' => [], 'degraded' => []];
        }

        $accounts = $space->accounts()->get();
        $scopes = app(AccountScopes::class);

        return [
            'disconnected' => $accounts
                ->whereNotNull('disconnected_at')
                ->map(fn (Account $account): string => (string) $account->id)
                ->values()
                ->all(),

            'degraded' => $accounts
                ->whereNull('disconnected_at')
                ->flatMap(fn (Account $account): array => array_map(
                    fn (AccountCapability $capability): string => $account->id.':'.$capability->value,
                    $scopes->unavailableCapabilities($account),
                ))
                ->values()
                ->all(),
        ];
    }
}
