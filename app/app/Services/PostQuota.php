<?php

namespace App\Services;

use App\Enums\Plan;
use App\Enums\PostStatus;
use App\Models\Post;
use App\Models\PostUsage;
use App\Models\Space;
use App\Models\User;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class PostQuota
{
    public function __construct(private AccountQuota $accountQuota) {}

    /**
     * Record a published post for its owner and creation month, for good, even
     * when the post is deleted later.
     *
     * The unique post id makes this safe to repeat.
     */
    public function recordPublished(Post $post, Space $space): void
    {
        if ($post->parent_id !== null || ($post->metadata['imported_at'] ?? null) !== null) {
            return;
        }

        PostUsage::query()->firstOrCreate(['post_id' => $post->id], [
            'owner_id' => $space->user_id,
            'space_id' => $space->id,
            'quota_month' => $post->created_at->copy()->utc()->startOfMonth()->toDateString(),
        ]);
    }

    public function postsUsedThisMonth(User $owner): int
    {
        return $this->countedThisMonth()->where('owner_id', $owner->id)->count();
    }

    /**
     * Count published posts from their usage record, and other non-draft posts
     * directly.
     *
     * Imports and thread replies are free. The month is the one the post was
     * created in, in UTC.
     */
    private function countedThisMonth(): Builder
    {
        $month = Carbon::now('UTC')->startOfMonth();
        $reservations = Post::query()
            ->join('accounts', 'accounts.id', '=', 'posts.account_id')
            ->join('spaces', 'spaces.id', '=', 'accounts.space_id')
            ->whereNull('spaces.deleted_at')
            ->where('posts.status', '!=', PostStatus::Draft)
            ->whereNull('posts.metadata->imported_at')
            ->where('posts.created_at', '>=', $month)
            ->whereNull('posts.parent_id')
            ->whereNotExists(PostUsage::query()->select('id')->whereColumn('post_usage.post_id', 'posts.id'))
            ->select('spaces.user_id as owner_id', 'spaces.id as space_id');

        $published = PostUsage::query()
            ->where('quota_month', '>=', $month->toDateString())
            ->where('quota_month', '<', $month->copy()->addMonth()->toDateString())
            ->select('owner_id', 'space_id');

        return DB::query()->fromSub($reservations->unionAll($published), 'quota_usage');
    }

    /**
     * @param  array<int, int>  $ownerIds
     * @return Collection<int, int>
     */
    public function postsUsedThisMonthFor(array $ownerIds): Collection
    {
        if ($ownerIds === []) {
            return collect();
        }

        return $this->countedThisMonth()
            ->whereIn('owner_id', $ownerIds)
            ->groupBy('owner_id')
            ->selectRaw('owner_id, count(*) as total')
            ->pluck('total', 'owner_id')
            ->map(fn ($total) => (int) $total);
    }

    /**
     * Includes deleted spaces when their ids are given, so an owner's total can
     * exceed the sum of their visible spaces.
     *
     * @param  array<int, int>  $spaceIds
     * @return Collection<int, int>
     */
    public function postsUsedThisMonthBySpace(array $spaceIds): Collection
    {
        if ($spaceIds === []) {
            return collect();
        }

        return $this->countedThisMonth()
            ->whereIn('space_id', $spaceIds)
            ->groupBy('space_id')
            ->selectRaw('space_id, count(*) as total')
            ->pluck('total', 'space_id')
            ->map(fn ($total) => (int) $total);
    }

    public function monthlyLimit(User $owner): ?int
    {
        if ($owner->hasGiftedPlan()) {
            return null;
        }

        return $this->accountQuota->currentPlan($owner)->monthlyPostLimit();
    }

    /**
     * Get the posts left this month, or null when the plan is unlimited.
     */
    public function remainingThisMonth(User $owner): ?int
    {
        $limit = $this->monthlyLimit($owner);

        if ($limit === null) {
            return null;
        }

        return max(0, $limit - $this->postsUsedThisMonth($owner));
    }

    public function canCreatePost(User $owner): bool
    {
        return $this->canCreatePosts($owner, 1);
    }

    /**
     * Determine if the owner has room for this many posts, one per targeted
     * account.
     */
    public function canCreatePosts(User $owner, int $count): bool
    {
        $remaining = $this->remainingThisMonth($owner);

        return $remaining === null || $count <= $remaining;
    }

    /**
     * Get the error shown when a submission doesn't fit.
     *
     * Say "posts", never "slots", which are the weekly posting times. An owner
     * back on Free is told that earlier posts this month still count.
     */
    public function limitMessage(User $owner, int $needed = 1): string
    {
        $label = $this->currentPlanLabel($owner);
        $remaining = $this->remainingThisMonth($owner) ?? 0;

        if (! $owner->hasGiftedPlan() && $this->accountQuota->currentPlan($owner) === Plan::None) {
            return 'Choose a plan to create posts.';
        }

        $offer = 'Upgrade to create more.';

        if ($remaining < 1) {
            $limit = $this->monthlyLimit($owner);

            if ($owner->hasUsedTrial() && ! ($owner->subscription('default')?->valid() ?? false)) {
                return "Your previous trial or paid access has ended, so you're now on the Free plan. Its {$limit}-post monthly limit includes posts created earlier this month. Upgrade to create more.";
            }

            return "You've hit the {$label} plan limit of {$limit} posts this month. {$offer}";
        }

        $noun = $needed === 1 ? 'post' : 'posts';
        $verb = $remaining === 1 ? 'is' : 'are';

        return "This counts as {$needed} {$noun} (one per account) but only {$remaining} {$verb} left on your {$label} plan this month. {$offer}";
    }

    public function currentPlanLabel(User $owner): string
    {
        if ($owner->hasGiftedPlan()) {
            return 'Gifted';
        }

        return $this->accountQuota->currentPlan($owner)->label();
    }
}
