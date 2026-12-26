<?php

namespace App\Jobs;

use App\Enums\WebhookEvent;
use App\Models\Account;
use App\Models\CommentReply;
use App\Models\InboxComment;
use App\Models\Post;
use App\Models\ScheduledComment;
use App\Services\Comments\InboxCommentWriter;
use App\Services\WebhookDispatcher;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;

class ProcessInboundComment implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    /** @var int[] */
    public array $backoff = [30, 120, 300];

    /**
     * @param  array<string, mixed>  $row  Normalized comment row from the webhook.
     */
    public function __construct(public array $row) {}

    /**
     * This makes no API call. The hourly sync adds the avatar and the badge
     * later.
     */
    public function handle(InboxCommentWriter $writer, WebhookDispatcher $dispatcher): void
    {
        $resolved = $this->resolveOwner();

        if ($resolved === null) {
            if ($this->isOrphanedRecipient()) {
                // Give the connection time to be saved. The webhook itself is
                // stored.
                if ($this->attempts() < $this->tries) {
                    $this->release($this->backoff[$this->attempts() - 1]);
                } elseif ($this->recipientIsDisconnected()) {
                    // Kept in failed_jobs to run again after a reconnect.
                    // Unlike an exception, fail() sends no Sentry report.
                    $this->fail(new \RuntimeException('Inbound comment for a disconnected account '.($this->row['remote_comment_id'] ?? 'unknown')));
                } else {
                    Log::info('Ignoring inbound comment for an unconnected recipient', [
                        'social' => $this->row['social'],
                        'recipient_id' => $this->row['root_owner_id'],
                        'remote_comment_id' => $this->row['remote_comment_id'] ?? null,
                    ]);
                }

                return;
            }

            // The webhook can arrive before our own post is saved, so throw to
            // try again.
            throw new \RuntimeException('Unmappable inbound comment '.($this->row['remote_comment_id'] ?? 'unknown'));
        }

        [$account, $post] = $resolved;
        $row = $this->row;
        $row['metadata'] ??= [];

        // Instagram sends the author's id. Threads doesn't, but its handles are
        // unique.
        if (! ($row['is_owned_by_me'] ?? false)) {
            if (! empty($row['remote_author_id'])) {
                $row['is_owned_by_me'] = (string) $row['remote_author_id'] === (string) $account->sid;
            } elseif ($account->handler !== null && ! empty($row['author_username'])) {
                $row['is_owned_by_me'] = strcasecmp($row['author_username'], $account->handler) === 0;
            }
        }

        $comment = $writer->store($account, $post, $row);

        // The parent was never seen, so fetch the missing comments in another
        // job. The hourly sync can't, because it only covers posts published
        // with Zilfu.
        if (
            $comment->thread_root_remote_id === $comment->remote_comment_id
            && $comment->remote_parent_id !== null
            && $comment->remote_parent_id !== $comment->remote_post_id
        ) {
            ResolveCommentAncestry::dispatch($comment);
        }

        if ($comment->wasRecentlyCreated && ! $comment->is_owned_by_me) {
            $dispatcher->dispatch(WebhookEvent::CommentReceived, $account->space, [
                'inbox_comment_id' => $comment->id,
                'account_id' => $account->id,
                'post_id' => $comment->post_id,
                'remote_comment_id' => $comment->remote_comment_id,
                'author_username' => $comment->author_username,
                'content' => $comment->content,
                'permalink' => $comment->permalink,
            ]);
        }
    }

    private function isOrphanedRecipient(): bool
    {
        $social = $this->row['social'] ?? null;
        $ownerId = $this->row['root_owner_id'] ?? null;

        // Only these platforms name the receiving account in the webhook. A
        // disconnected account counts too, because its webhooks can't be
        // stopped without a token.
        return in_array($social, ['facebook', 'instagram'], true)
            && is_string($ownerId) && $ownerId !== ''
            && ! Account::query()
                ->where('social', $social)
                ->where('sid', $ownerId)
                ->whereNull('disconnected_at')
                ->exists();
    }

    private function recipientIsDisconnected(): bool
    {
        return Account::query()
            ->where('social', $this->row['social'])
            ->where('sid', $this->row['root_owner_id'])
            ->whereNotNull('disconnected_at')
            ->exists();
    }

    /**
     * Find the account and post a reply belongs to, by its target, its parent
     * comment, and then the root post's author.
     *
     * @return array{0: Account, 1: ?Post}|null
     */
    private function resolveOwner(): ?array
    {
        $row = $this->row;
        $social = $row['social'] ?? 'threads';
        $targetId = $row['target_id'] ?? null;

        if ($targetId !== null) {
            $post = Post::query()
                ->where('metadata->platform_id', $targetId)
                ->whereHas('account', fn ($q) => $q->where('social', $social))
                ->first();

            if ($post !== null) {
                return [$post->account, $post];
            }

            $scheduled = ScheduledComment::query()
                ->where('metadata->platform_id', $targetId)
                ->whereHas('account', fn ($q) => $q->where('social', $social))
                ->first();

            if ($scheduled !== null) {
                return [$scheduled->account, $scheduled->post];
            }

            $reply = CommentReply::query()
                ->where('metadata->platform_id', $targetId)
                ->whereHas('account', fn ($q) => $q->where('social', $social))
                ->first();

            if ($reply !== null) {
                return [$reply->account, $reply->inboxComment?->post];
            }
        }

        $parentId = $row['remote_parent_id'] ?? null;

        if ($parentId !== null) {
            $parent = InboxComment::query()
                ->where('remote_comment_id', $parentId)
                ->whereHas('account', fn ($q) => $q->where('social', $social))
                ->first();

            if ($parent !== null) {
                return [$parent->account, $parent->post];
            }
        }

        $ownerId = $row['root_owner_id'] ?? null;

        if ($ownerId !== null) {
            $account = Account::query()
                ->where('sid', $ownerId)
                ->where('social', $social)
                ->whereNull('disconnected_at')
                ->first();

            if ($account !== null) {
                $post = isset($row['remote_post_id'])
                    ? Post::query()
                        ->where('account_id', $account->id)
                        ->where('metadata->platform_id', $row['remote_post_id'])
                        ->first()
                    : null;

                return [$account, $post];
            }
        }

        return null;
    }
}
