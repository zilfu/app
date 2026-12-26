<?php

namespace App\Services\Comments;

use App\Exceptions\OAuthRefreshException;
use App\Models\InboxComment;
use App\Services\OAuth\OAuthManager;

class CommentAncestryResolver
{
    /**
     * Real reply chains are far shallower.
     */
    private const MAX_DEPTH = 10;

    public function __construct(
        private CommentManager $comments,
        private InboxCommentWriter $writer,
        private OAuthManager $oauth,
    ) {}

    /**
     * Fetch the missing ancestors of a comment, then join the conversation back
     * together.
     *
     * This repairs threads whose webhooks were missed on posts we don't poll.
     * It stops at a known comment, the root post, or anything unreadable.
     *
     * @return bool Whether any missing turn was backfilled.
     */
    public function resolve(InboxComment $comment): bool
    {
        $account = $comment->account;

        if (! $this->oauth->isEnabled($account->social)) {
            return false;
        }

        try {
            $this->oauth->ensureFreshToken($account);
        } catch (OAuthRefreshException $e) {
            if (! $e->requiresReconnect) {
                report($e);
            }

            return false;
        }

        $driver = $this->comments->driver($account->social);

        $chain = [];
        $parentId = $comment->remote_parent_id;

        while ($parentId !== null && count($chain) < self::MAX_DEPTH) {
            if ($parentId === $comment->remote_post_id) {
                break;
            }

            $known = InboxComment::query()
                ->where('account_id', $account->id)
                ->where('remote_comment_id', $parentId)
                ->exists();

            if ($known) {
                break;
            }

            $row = $driver->fetchComment($account, $parentId);

            // Unreadable, or a root post with nothing above it.
            if ($row === null || $row['remote_parent_id'] === null) {
                break;
            }

            $chain[] = $row;
            $parentId = (string) $row['remote_parent_id'];
        }

        if ($chain === []) {
            return false;
        }

        // Store the topmost first, so every parent exists before its child.
        foreach (array_reverse($chain) as $row) {
            $this->writer->store($account, null, $row);
        }

        return true;
    }
}
