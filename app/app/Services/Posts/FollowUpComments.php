<?php

namespace App\Services\Posts;

use App\Enums\PostStatus;
use App\Enums\ScheduledCommentStatus;
use App\Models\Post;
use App\Models\ScheduledComment;
use App\Models\User;
use App\Services\Publishing\PublishManager;

/**
 * The comment that is added some minutes after a post goes live.
 *
 * Callers check who may act.
 */
class FollowUpComments
{
    public function __construct(private PublishManager $publish) {}

    /**
     * Attach a comment to a post, and schedule it at once when the post is
     * already live.
     *
     * @throws \Symfony\Component\HttpKernel\Exception\HttpException
     */
    public function attach(Post $post, User $user, string $content, int $delayMinutes): ScheduledComment
    {
        if (! $this->publish->supportsReply($post->account->social)) {
            abort(422, "Scheduled comments aren't supported on {$post->account->social} yet.");
        }

        if ($post->isStory()) {
            abort(422, 'A Story cannot have a follow-up comment.');
        }

        $exists = $post->scheduledComments()
            ->whereNotIn('status', [ScheduledCommentStatus::Cancelled, ScheduledCommentStatus::Error])
            ->exists();

        if ($exists) {
            abort(422, 'This post already has a scheduled comment.');
        }

        $comment = $post->scheduledComments()->create([
            'content' => $content,
            'delay_minutes' => $delayMinutes,
            'status' => ScheduledCommentStatus::Pending,
            'account_id' => $post->account_id,
            'user_id' => $user->id,
        ]);

        $platformId = $post->metadata['platform_id'] ?? null;

        if ($post->status === PostStatus::Published && $platformId !== null) {
            $comment->update([
                'status' => ScheduledCommentStatus::Scheduled,
                'reply_to_platform_id' => $platformId,
                'scheduled_at' => ($post->published_at ?? now())->copy()->addMinutes($comment->delay_minutes),
            ]);
        }

        return $comment;
    }

    /**
     * Change a comment that hasn't gone out. Only the keys in `$changes` are
     * written.
     *
     * @param  array{content?: string, delay_minutes?: int}  $changes
     */
    public function edit(ScheduledComment $comment, array $changes): ScheduledComment
    {
        $updates = [];

        if (array_key_exists('content', $changes)) {
            $updates['content'] = $changes['content'];
        }

        if (array_key_exists('delay_minutes', $changes)) {
            $updates['delay_minutes'] = $changes['delay_minutes'];

            if ($comment->status === ScheduledCommentStatus::Scheduled && $comment->post->published_at !== null) {
                $updates['scheduled_at'] = $comment->post->published_at->copy()->addMinutes($changes['delay_minutes']);
            }
        }

        if (! empty($updates)) {
            $comment->update($updates);
        }

        return $comment;
    }

    /**
     * @throws \Symfony\Component\HttpKernel\Exception\HttpException
     */
    public function cancel(ScheduledComment $comment): void
    {
        if (in_array($comment->status, [ScheduledCommentStatus::Published, ScheduledCommentStatus::Processing], true)) {
            abort(422, 'This comment can no longer be cancelled.');
        }

        $comment->update(['status' => ScheduledCommentStatus::Cancelled]);
    }
}
