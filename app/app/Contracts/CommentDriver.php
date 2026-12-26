<?php

namespace App\Contracts;

use App\Enums\CommentIngestion;
use App\Models\Account;

/**
 * Reads the comments on our published posts for the inbox. Replies are up to
 * PublishDriver.
 *
 * Webhooks and polling both return a comment as this array:
 *
 * @phpstan-type CommentRow array{
 *     social: string,
 *     remote_comment_id: string,
 *     remote_parent_id: ?string,
 *     remote_post_id: ?string,
 *     target_id: ?string,
 *     remote_author_id: ?string,
 *     author_username: ?string,
 *     author_name: ?string,
 *     author_avatar: ?string,
 *     content: ?string,
 *     permalink: ?string,
 *     is_owned_by_me: bool,
 *     remote_created_at: ?string,
 *     root_owner_id: ?string,
 *     metadata: array<string, mixed>,
 * }
 */
interface CommentDriver
{
    /**
     * Get how comments arrive in the inbox, or null when the platform doesn't
     * support them.
     */
    public function commentIngestion(): ?CommentIngestion;

    /**
     * Get every comment under one of our published posts.
     *
     * @return list<CommentRow>
     */
    public function listComments(Account $account, string $rootRemoteId): array;

    /**
     * Get one comment by its remote id, or null when it isn't readable.
     *
     * Used to fetch the missing parents of a reply.
     *
     * @return ?CommentRow
     */
    public function fetchComment(Account $account, string $remoteId): ?array;

    public function verifyWebhookSignature(string $rawBody, ?string $signature): bool;

    /**
     * @param  array<string, mixed>  $payload
     * @return list<CommentRow>
     */
    public function parseWebhookPayload(array $payload): array;
}
