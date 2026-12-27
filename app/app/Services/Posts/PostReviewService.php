<?php

namespace App\Services\Posts;

use App\Enums\PostStatus;
use App\Enums\WebhookEvent;
use App\Jobs\PublishPost;
use App\Mail\Approvals\ApprovalRequested;
use App\Mail\Approvals\ChangesRequested;
use App\Mail\Approvals\NewReviewComment;
use App\Mail\Approvals\PostApproved;
use App\Models\Post;
use App\Models\PostReview;
use App\Models\ReviewComment;
use App\Models\Space;
use App\Models\User;
use App\Services\PostQuota;
use App\Services\WebhookDispatcher;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;

class PostReviewService
{
    public function __construct(
        private WebhookDispatcher $webhooks,
        private PostQuota $quota,
    ) {}

    /**
     * Submit a post for approval, reusing its existing review if it has one.
     *
     * A draft starts counting toward the monthly quota here, so approving it
     * later is free.
     */
    public function submit(
        Space $space,
        Post $post,
        User $requester,
        bool $publishNow,
        ?Carbon $scheduledAt,
        bool $notifyApprovers = true,
    ): PostReview {
        $review = DB::transaction(function () use ($space, $post, $requester, $publishNow, $scheduledAt) {
            $owner = $space->user;

            if ($owner !== null && $this->submissionChargesQuota($post)) {
                // Lock the owner, so two submissions can't both slip past the
                // cap.
                User::query()->whereKey($owner->getKey())->lockForUpdate()->first();

                if (! $this->quota->canCreatePost($owner)) {
                    abort(422, $this->quota->limitMessage($owner));
                }
            }

            $review = PostReview::query()
                ->where('post_id', $post->id)
                ->lockForUpdate()
                ->first();

            // Keep the previous decision as history before the row is reused.
            if ($review !== null && $review->decision !== null) {
                $this->archiveRound($review);
            }

            $review ??= new PostReview(['post_id' => $post->id]);

            $review->fill([
                'space_id' => $space->id,
                'requested_by_user_id' => $requester->id,
                'requested_at' => now(),
                'decided_by_user_id' => null,
                'decided_by_name' => null,
                'decision' => null,
                'decided_at' => null,
                'publish_now' => $publishNow,
                'scheduled_at' => $publishNow ? null : $scheduledAt,
            ])->save();

            $this->threadQuery($post->id)->update([
                'status' => PostStatus::PendingApproval,
                'scheduled_at' => $publishNow ? null : $scheduledAt,
            ]);

            return $review;
        });

        if ($notifyApprovers) {
            $this->notifyApprovers(collect([$review]));
        }

        return $review;
    }

    /**
     * Notify once per submission, even when it created a review for each
     * account.
     *
     * @param  Collection<int, PostReview>  $reviews
     */
    public function notifyApprovers(Collection $reviews): void
    {
        /** @var PostReview|null $first */
        $first = $reviews->first();

        if ($first === null) {
            return;
        }

        foreach ($first->approvers() as $approver) {
            Mail::to($approver->email)->send(new ApprovalRequested($first, $approver, $reviews->count()));
        }
    }

    /**
     * Approve a review by scheduling the post, or publishing it immediately.
     */
    public function approve(PostReview $review, User|GuestReviewer $decider): PostReview
    {
        $review = DB::transaction(function () use ($review, $decider) {
            $review = $this->lockPending($review);

            // No quota check here, because the post already counted when it was
            // submitted.
            $this->threadQuery($review->post_id)->update([
                'status' => PostStatus::Scheduled,
                'scheduled_at' => $review->publish_now ? now() : $review->scheduled_at,
            ]);

            $review->fill([
                ...$this->deciderColumns($decider),
                'decision' => PostReview::DECISION_APPROVED,
                'decided_at' => now(),
            ])->save();

            return $review;
        });

        if ($review->publish_now) {
            if ($review->post !== null) {
                PublishPost::dispatch($review->post);
            }
        } else {
            $this->dispatchScheduledWebhooks($review);
        }

        Mail::to($review->requester->email)->send(new PostApproved($review));

        return $review;
    }

    /**
     * Send a pending review back to draft with actionable feedback.
     */
    public function requestChanges(
        PostReview $review,
        User|GuestReviewer $decider,
        ?string $comment,
    ): PostReview {
        $review = DB::transaction(function () use ($review, $decider, $comment) {
            $review = $this->lockPending($review);

            $this->threadQuery($review->post_id)->update([
                'status' => PostStatus::Draft,
                'scheduled_at' => null,
            ]);

            $review->fill([
                ...$this->deciderColumns($decider),
                'decision' => PostReview::DECISION_CHANGES_REQUESTED,
                'decided_at' => now(),
            ])->save();

            if ($comment !== null && trim($comment) !== '') {
                $review->comments()->create([
                    'user_id' => $decider instanceof User ? $decider->id : null,
                    'author_name' => $decider instanceof GuestReviewer ? $decider->name : null,
                    'body' => $comment,
                ]);
            }

            return $review;
        });

        Mail::to($review->requester->email)->send(new ChangesRequested($review, $comment));

        return $review;
    }

    /**
     * Pull a post back out of review, so its author can edit it again.
     */
    public function withdraw(PostReview $review): void
    {
        DB::transaction(function () use ($review) {
            $review = $this->lockPending($review);

            $this->threadQuery($review->post_id)->update([
                'status' => PostStatus::Draft,
                'scheduled_at' => null,
            ]);

            $review->delete();
        });
    }

    public function comment(PostReview $review, User $author, string $body): ReviewComment
    {
        $comment = $review->comments()->create([
            'user_id' => $author->id,
            'body' => $body,
        ]);

        $this->notifyNewComment($review, $comment, $author);

        return $comment;
    }

    /**
     * Get the reviewed post and its thread replies, whose status changes
     * together.
     */
    private function threadQuery(int $postId): Builder
    {
        return Post::query()->where(function (Builder $query) use ($postId) {
            $query->where('id', $postId)->orWhere('parent_id', $postId);
        });
    }

    /**
     * @return array{decided_by_user_id: int|null, decided_by_name: string|null}
     */
    private function deciderColumns(User|GuestReviewer $decider): array
    {
        return [
            'decided_by_user_id' => $decider instanceof User ? $decider->id : null,
            'decided_by_name' => $decider instanceof GuestReviewer ? $decider->name : null,
        ];
    }

    private function archiveRound(PostReview $review): void
    {
        $review->rounds()->create([
            'requested_by_user_id' => $review->requested_by_user_id,
            'requested_at' => $review->requested_at,
            'decided_by_user_id' => $review->decided_by_user_id,
            'decided_by_name' => $review->decided_by_name,
            'decision' => $review->decision,
            'decided_at' => $review->decided_at,
            'publish_now' => $review->publish_now,
            'scheduled_at' => $review->scheduled_at,
        ]);
    }

    /**
     * Lock the review, and fail if someone has already decided on it.
     */
    private function lockPending(PostReview $review): PostReview
    {
        $fresh = PostReview::query()->whereKey($review->getKey())->lockForUpdate()->first();

        $stillPending = $fresh !== null
            && $fresh->isPending()
            && Post::query()
                ->whereKey($fresh->post_id)
                ->where('status', PostStatus::PendingApproval)
                ->exists();

        if (! $stillPending) {
            abort(409, 'This post is no longer awaiting approval.');
        }

        return $fresh;
    }

    /**
     * Determine if this submission adds to the monthly quota.
     *
     * Only a draft created this month does. Thread replies never count.
     */
    private function submissionChargesQuota(Post $post): bool
    {
        if ($post->status !== PostStatus::Draft || $post->parent_id !== null) {
            return false;
        }

        return $post->created_at >= Carbon::now('UTC')->startOfMonth();
    }

    private function dispatchScheduledWebhooks(PostReview $review): void
    {
        $post = $review->post()->with('account.space')->first();
        $space = $post?->account?->space;

        if ($post === null || $space === null) {
            return;
        }

        $this->webhooks->dispatch(WebhookEvent::PostScheduled, $space, [
            'post_id' => $post->id,
            'cluster_id' => $post->cluster_id,
            'account_id' => $post->account_id,
            'scheduled_at' => $post->scheduled_at?->toIso8601String(),
        ]);
    }

    private function notifyNewComment(PostReview $review, ReviewComment $comment, User $author): void
    {
        $review->loadMissing(['requester', 'comments.author']);

        foreach ($review->participants() as $user) {
            if ($user->id === $author->id) {
                continue;
            }

            Mail::to($user->email)->send(new NewReviewComment($review, $comment));
        }
    }
}
