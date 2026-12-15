<?php

namespace App\Contracts;

use App\Models\Account;

/**
 * Direct messages for the Inbox: how a platform delivers private messages to
 * a connected account and how we answer them. Kept apart from CommentDriver
 * because messages have no post, no parent chain and their own send API.
 *
 * A normalized message row is what the webhook parser emits:
 *
 * @phpstan-type MessageRow array{
 *     social: string,
 *     remote_message_id: string,
 *     owner_id: string,
 *     participant_id: string,
 *     is_owned_by_me: bool,
 *     is_deleted: bool,
 *     content: ?string,
 *     attachments: list<string>,
 *     remote_created_at: ?string,
 * }
 */
interface MessageDriver
{
    /**
     * Whether messages are switched on for this platform. They need a scope
     * Meta grants only after app review, so they stay off until then.
     */
    public function enabled(): bool;

    /**
     * Normalize an inbound webhook payload into message rows. Events that are
     * not messages (reads, reactions, postbacks) are skipped.
     *
     * @param  array<string, mixed>  $payload
     * @return list<MessageRow>
     */
    public function parseWebhookPayload(array $payload): array;

    /**
     * The name, handle and picture of the person on the other side, or null
     * when the platform won't share them.
     *
     * @return array{username: ?string, name: ?string, avatar: ?string}|null
     */
    public function fetchParticipant(Account $account, string $participantId): ?array;

    /**
     * Send a text message and return its remote id.
     */
    public function sendMessage(Account $account, string $recipientId, string $text): string;
}
