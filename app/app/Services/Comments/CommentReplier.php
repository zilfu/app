<?php

namespace App\Services\Comments;

use App\Enums\CommentReplyStatus;
use App\Jobs\PublishCommentReply;
use App\Models\CommentReply;
use App\Models\InboxComment;
use App\Models\User;
use App\Services\Publishing\PublishManager;
use Illuminate\Support\Arr;

/**
 * Answers the comments in the inbox.
 *
 * Callers check who may act.
 */
class CommentReplier
{
    public function __construct(private PublishManager $publish) {}

    /**
     * Queue a public reply to a comment.
     *
     * @throws \Symfony\Component\HttpKernel\Exception\HttpException
     */
    public function send(InboxComment $comment, User $user, string $content): CommentReply
    {
        $this->ensureCanReplyTo($comment);

        $reply = $comment->replies()->create([
            'status' => CommentReplyStatus::Draft,
            'account_id' => $comment->account_id,
            'user_id' => $user->id,
            'content' => $content,
            // Reply to their latest comment, so the platform threads it
            // correctly.
            'reply_to_remote_id' => $this->latestInboundRemoteId($comment),
        ]);

        PublishCommentReply::dispatch($reply);

        return $reply;
    }

    /**
     * Send a failed reply again.
     *
     * @throws \Symfony\Component\HttpKernel\Exception\HttpException
     */
    public function retry(CommentReply $reply): CommentReply
    {
        abort_unless($reply->status === CommentReplyStatus::Error, 422, "This reply isn't in a failed state.");

        $comment = $reply->inboxComment;

        // Fail now with a clear message, instead of in the job.
        abort_if($comment === null, 422, 'The comment this reply targets no longer exists.');
        $this->ensureCanReplyTo($comment);

        // Of several simultaneous retries only one can update the row, so only
        // one job is queued.
        $flipped = CommentReply::query()
            ->whereKey($reply->getKey())
            ->where('status', CommentReplyStatus::Error)
            ->update(['status' => CommentReplyStatus::Draft]);

        abort_if($flipped === 0, 422, "This reply isn't in a failed state.");

        // Clear the old error and reply to the latest comment, because the
        // previous one may have been removed.
        $reply->update([
            'status' => CommentReplyStatus::Draft,
            'reply_to_remote_id' => $this->latestInboundRemoteId($comment),
            'metadata' => Arr::except($reply->metadata ?? [], ['error', 'failed_at']),
        ]);

        // Dispatched last, so the job doesn't start before the reply is saved.
        // The user is watching, so a second failure needs no email.
        PublishCommentReply::dispatch($reply, notifyOnFailure: false);

        return $reply;
    }

    private function ensureCanReplyTo(InboxComment $comment): void
    {
        abort_if($comment->removed_at !== null, 422, 'This comment was removed and can no longer be replied to.');

        $social = $comment->account->social;

        abort_unless($this->publish->supportsReply($social), 422, "Replying isn't supported on {$social} yet.");
    }

    /**
     * Get the remote id of the latest inbound comment that still exists, or of
     * the given one.
     */
    private function latestInboundRemoteId(InboxComment $comment): string
    {
        $latest = InboxComment::query()
            ->where('account_id', $comment->account_id)
            ->where('thread_root_remote_id', $comment->thread_root_remote_id)
            ->where('is_owned_by_me', false)
            ->whereNull('removed_at')
            ->orderByDesc('remote_created_at')
            ->orderByDesc('id')
            ->first();

        return ($latest ?? $comment)->remote_comment_id;
    }
}
