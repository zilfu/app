<?php

namespace App\Services;

use App\Enums\PostCreatedWith;
use App\Enums\PostStatus;
use App\Models\Account;
use App\Models\BioPage;
use App\Models\OrganizationMember;
use App\Models\PersonalAccessToken;
use App\Models\Post;
use App\Models\SharedReport;
use App\Models\User;
use App\Models\Webhook;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Builds the data for the backoffice user and organization pages. Both show the
 * same facts, so each method takes the scope.
 */
class BackofficeProfile
{
    public function __construct(
        private AccountQuota $accountQuota,
        private PostQuota $postQuota,
    ) {}

    /**
     * Get what a user's plan allows and how much of it is used.
     *
     * Pass the counts to batch them for a whole page. `is_gifted` lifts the
     * limits, whatever `plan_label` says.
     *
     * @return array{plan: string, plan_label: string, is_gifted: bool, subscribed: bool, subscription_status: string|null, accounts_used: int, max_connectable_accounts: int|null, posts_used_this_month: int, monthly_post_limit: int|null}
     */
    public function quota(User $user, ?int $accountsUsed = null, ?int $postsUsed = null): array
    {
        $plan = $this->accountQuota->currentPlan($user);

        return [
            'plan' => $plan->value,
            'plan_label' => $plan->label(),
            'is_gifted' => $user->hasGiftedPlan(),
            'subscribed' => $user->onPaidPlan(),
            'subscription_status' => $user->subscription('default')?->stripe_status,
            'accounts_used' => $accountsUsed ?? $this->accountQuota->accountsUsed($user),
            'max_connectable_accounts' => $this->accountQuota->maxConnectableAccounts($user),
            'posts_used_this_month' => $postsUsed ?? $this->postQuota->postsUsedThisMonth($user),
            'monthly_post_limit' => $this->postQuota->monthlyLimit($user),
        ];
    }

    /**
     * Get the organizations each user belongs to without owning them, in one
     * query for a whole page.
     *
     * Active memberships are listed only while the owner has plan access, best
     * plan first. Suspended ones are always listed, because they explain a
     * lockout.
     *
     * @param  array<int, int>  $userIds
     * @return Collection<int, array<int, array{organization: array{id: int, name: string}, plan_label: string, suspended: bool}>>
     */
    public function organizationAccess(array $userIds): Collection
    {
        if ($userIds === []) {
            return collect();
        }

        return OrganizationMember::query()
            ->whereIn('user_id', $userIds)
            ->with('organization.user.subscriptions')
            ->get()
            ->filter(function (OrganizationMember $membership) {
                $owner = $membership->organization?->user;

                return $owner !== null
                    && $owner->id !== $membership->user_id
                    && ($membership->quota_suspended_at !== null || $this->accountQuota->hasPlanAccess($owner));
            })
            ->sortBy([
                fn (OrganizationMember $a, OrganizationMember $b) => ($a->quota_suspended_at !== null) <=> ($b->quota_suspended_at !== null),
                fn (OrganizationMember $a, OrganizationMember $b) => $this->planRank($b->organization->user) <=> $this->planRank($a->organization->user),
                fn (OrganizationMember $a, OrganizationMember $b) => $a->organization->name <=> $b->organization->name,
            ])
            ->groupBy('user_id')
            ->map(fn (Collection $memberships) => $memberships
                ->map(fn (OrganizationMember $membership) => [
                    'organization' => ['id' => $membership->organization->id, 'name' => $membership->organization->name],
                    'plan_label' => $this->postQuota->currentPlanLabel($membership->organization->user),
                    'suspended' => $membership->quota_suspended_at !== null,
                ])
                ->values()
                ->all());
    }

    private function planRank(User $owner): int
    {
        return $owner->hasGiftedPlan()
            ? PHP_INT_MAX
            : $this->accountQuota->currentPlan($owner)->accountLimit();
    }

    /**
     * Get the quota, the subscription's status and the payment method.
     */
    public function billing(User $user): array
    {
        $user->loadMissing('subscriptions');
        $subscription = $user->subscription('default');

        return [
            ...$this->quota($user),
            'on_trial' => (bool) $subscription?->onTrial(),
            'trial_started_at' => $user->trial_started_at?->toISOString(),
            'trial_ends_at' => $subscription?->trial_ends_at?->toISOString(),
            'cancels_at' => $subscription?->ends_at?->toISOString(),
            'customer_since' => $user->subscriptions->where('type', 'default')->min('created_at')?->toISOString(),
            'payment_method' => $user->pm_type
                ? ['brand' => $user->pm_type, 'last_four' => $user->pm_last_four]
                : null,
            'legacy_free_plan_at' => $user->legacy_free_plan_at?->toISOString(),
        ];
    }

    /**
     * Count the root posts in scope by status. Imported posts only count in
     * `imported`.
     *
     * @param  Builder<Post>  $posts
     */
    public function postStats(Builder $posts): array
    {
        $roots = fn () => (clone $posts)->whereNull('posts.parent_id');
        $authored = fn () => $roots()->whereNull('posts.metadata->imported_at');
        $since = now()->subDays(30);

        return [
            'created' => $authored()->count(),
            'imported' => $roots()->whereNotNull('posts.metadata->imported_at')->count(),
            'scheduled' => $authored()->where('posts.status', PostStatus::Scheduled)->count(),
            'published_last_30_days' => $authored()->where('posts.status', PostStatus::Published)
                ->where('posts.published_at', '>=', $since)->count(),
            'failed_last_30_days' => $authored()->where('posts.status', PostStatus::Error)
                ->where('posts.updated_at', '>=', $since)->count(),
            'last_published_at' => ($last = $authored()->where('posts.status', PostStatus::Published)
                ->max('posts.published_at')) ? Carbon::parse($last)->toISOString() : null,
        ];
    }

    /**
     * Count the root posts in scope by how they were created, and the people
     * who wrote them. Imported posts are left out.
     *
     * Someone who creates posts in two ways counts in both.
     *
     * @param  Builder<Post>  $posts
     * @return list<array{source: string, posts: int, users: int}>
     */
    public function postSources(Builder $posts): array
    {
        $counts = (clone $posts)
            ->whereNull('posts.parent_id')
            ->whereNull('posts.metadata->imported_at')
            ->selectRaw('posts.created_with, COUNT(*) as posts, COUNT(DISTINCT posts.user_id) as users')
            ->groupBy('posts.created_with')
            ->toBase()->get()
            ->keyBy(fn (object $row): string => $row->created_with ?? PostCreatedWith::UNKNOWN);

        return array_map(fn (string $source): array => [
            'source' => $source,
            'posts' => (int) ($counts->get($source)->posts ?? 0),
            'users' => (int) ($counts->get($source)->users ?? 0),
        ], PostCreatedWith::writtenSources());
    }

    /**
     * Get the newest root posts in scope, optionally with one status, and the
     * error of each failed one.
     *
     * @param  Builder<Post>  $posts
     */
    public function recentPosts(Builder $posts, int $limit = 20, ?PostStatus $status = null): array
    {
        return (clone $posts)
            ->whereNull('posts.parent_id')
            ->whereNull('posts.metadata->imported_at')
            ->when($status, fn (Builder $query) => $query->where('posts.status', $status))
            ->with([
                'user:id,name',
                'account:id,space_id,social,display_name,handler,avatar',
                'account.space:id,name',
            ])
            ->latest('posts.updated_at')
            ->latest('posts.id')
            ->limit($limit)
            ->get()
            ->map(fn (Post $post) => [
                'id' => $post->id,
                'excerpt' => Str::limit(trim((string) $post->content), 140),
                'status' => $post->status->value,
                'status_label' => $post->status === PostStatus::PendingApproval ? 'Pending approval' : $post->status->name,
                'created_with' => $post->created_with?->value,
                'error' => $post->status === PostStatus::Error ? ($post->metadata['error'] ?? null) : null,
                'date' => ($post->status === PostStatus::Error && isset($post->metadata['failed_at'])
                    ? $post->metadata['failed_at']
                    : ($post->published_at ?? $post->scheduled_at ?? $post->created_at)?->toISOString()),
                'author' => $post->user ? ['id' => $post->user->id, 'name' => $post->user->name] : null,
                'account' => $post->account ? [
                    'social' => $post->account->social,
                    'display_name' => $post->account->display_name,
                    'handler' => $post->account->handler,
                    'avatar' => $post->account->avatar,
                ] : null,
                'space' => $post->account?->space ? ['id' => $post->account->space->id, 'name' => $post->account->space->name] : null,
            ])
            ->all();
    }

    /**
     * Get the accounts in the given spaces, each with its state: disconnected,
     * parked or connected.
     *
     * @param  array<int, int>  $spaceIds
     */
    public function accounts(array $spaceIds): array
    {
        return Account::query()
            ->whereIn('space_id', $spaceIds)
            ->with('space:id,name')
            ->withCount(['posts as published_last_30_days' => fn ($query) => $query
                ->where('status', PostStatus::Published)
                ->where('published_at', '>=', now()->subDays(30))])
            ->orderBy('social')
            ->orderBy('display_name')
            ->get()
            ->map(fn (Account $account) => [
                'id' => $account->id,
                'social' => $account->social,
                'display_name' => $account->display_name,
                'handler' => $account->handler,
                'avatar' => $account->avatar,
                'space' => ['id' => $account->space->id, 'name' => $account->space->name],
                'status' => match (true) {
                    $account->disconnected_at !== null || ! $account->is_active => 'disconnected',
                    $account->quota_parked_at !== null => 'parked',
                    default => 'connected',
                },
                'connected_at' => $account->created_at->toISOString(),
                'disconnected_at' => $account->disconnected_at?->toISOString(),
                'analytics_fetched_at' => $account->analytics_fetched_at?->toISOString(),
                'published_last_30_days' => $account->published_last_30_days,
            ])
            ->all();
    }

    /**
     * Get the API keys and OAuth connections of the given users.
     *
     * Everyone gets a key at sign-up, so `last_used_at` shows real use. OAuth
     * tokens don't record their use, so their newest issue date stands in.
     *
     * @param  array<int, int>  $userIds
     */
    public function apiAccess(array $userIds): array
    {
        $names = User::query()->whereKey($userIds)->pluck('name', 'id');

        $keys = PersonalAccessToken::query()
            ->where('tokenable_type', (new User)->getMorphClass())
            ->whereIn('tokenable_id', $userIds)
            ->orderByDesc('last_used_at')
            ->get(['id', 'tokenable_id', 'name', 'last_used_at', 'expires_at', 'created_at'])
            ->map(fn (PersonalAccessToken $token) => [
                'id' => $token->id,
                'name' => $token->name,
                'user' => ['id' => $token->tokenable_id, 'name' => $names[$token->tokenable_id] ?? null],
                'last_used_at' => $token->last_used_at?->toISOString(),
                'expires_at' => $token->expires_at?->toISOString(),
                'created_at' => $token->created_at->toISOString(),
            ])
            ->all();

        $connections = DB::table('oauth_access_tokens')
            ->join('oauth_clients', 'oauth_clients.id', '=', 'oauth_access_tokens.client_id')
            ->whereIn('oauth_access_tokens.user_id', $userIds)
            ->where('oauth_access_tokens.revoked', false)
            ->groupBy('oauth_clients.id', 'oauth_clients.name', 'oauth_access_tokens.user_id')
            ->orderByDesc('last_issued_at')
            ->get([
                'oauth_clients.name as client',
                'oauth_access_tokens.user_id',
                DB::raw('max(oauth_access_tokens.created_at) as last_issued_at'),
            ])
            ->map(fn (object $row) => [
                'client' => $row->client,
                'user' => ['id' => (int) $row->user_id, 'name' => $names[$row->user_id] ?? null],
                'last_issued_at' => $row->last_issued_at ? Carbon::parse($row->last_issued_at)->toISOString() : null,
            ])
            ->all();

        return ['keys' => $keys, 'connections' => $connections];
    }

    /**
     * Get the webhooks, bio pages and shared reports of the given spaces.
     *
     * @param  array<int, int>  $spaceIds
     */
    public function spaceIntegrations(array $spaceIds): array
    {
        return [
            'webhooks' => Webhook::query()
                ->whereIn('space_id', $spaceIds)
                ->with('space:id,name')
                ->get()
                ->map(fn (Webhook $webhook) => [
                    'id' => $webhook->id,
                    'host' => parse_url((string) $webhook->url, PHP_URL_HOST) ?: $webhook->url,
                    'events' => count((array) $webhook->events),
                    'is_active' => (bool) $webhook->is_active,
                    'space' => $webhook->space?->name,
                ])
                ->all(),
            'bio_pages' => BioPage::query()
                ->whereIn('space_id', $spaceIds)
                ->with('space:id,name')
                ->get()
                ->map(fn (BioPage $page) => [
                    'id' => $page->id,
                    'slug' => $page->slug,
                    'url' => route('bio.public', $page->slug),
                    'is_enabled' => (bool) $page->is_enabled,
                    'space' => $page->space?->name,
                ])
                ->all(),
            'shared_reports' => [
                'count' => SharedReport::query()->whereIn('space_id', $spaceIds)->count(),
                'views' => (int) SharedReport::query()->whereIn('space_id', $spaceIds)->sum('view_count'),
            ],
        ];
    }
}
