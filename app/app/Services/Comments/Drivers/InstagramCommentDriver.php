<?php

namespace App\Services\Comments\Drivers;

use App\Contracts\CommentDriver;
use App\Enums\CommentIngestion;
use App\Models\Account;
use App\Services\Comments\Drivers\Concerns\VerifiesMetaWebhookSignature;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Http;

class InstagramCommentDriver implements CommentDriver
{
    use VerifiesMetaWebhookSignature;

    private const BASE = 'https://graph.instagram.com/v22.0';

    private const COMMENT_FIELDS = 'id,text,username,from,timestamp,parent_id';

    private const MAX_PAGES = 50;

    public function commentIngestion(): ?CommentIngestion
    {
        return CommentIngestion::Webhook;
    }

    /**
     * Get every comment under one of our posts, for missed webhooks and removed
     * comments.
     *
     * All pages of comments and of their replies must be read, because a
     * comment missing from this list is treated as deleted.
     */
    public function listComments(Account $account, string $rootRemoteId): array
    {
        $url = self::BASE."/{$rootRemoteId}/comments";
        $params = [
            'fields' => self::COMMENT_FIELDS.',replies{'.self::COMMENT_FIELDS.'}',
            'access_token' => $this->token($account),
        ];
        $rows = [];
        $pages = self::MAX_PAGES;

        for ($page = 0; $page < $pages; $page++) {
            // Even an empty query array would remove the query string of the
            // paging link.
            $response = ($params === [] ? Http::get($url) : Http::get($url, $params))->throw()->json();

            foreach ($response['data'] ?? [] as $value) {
                if (! is_array($value) || ! isset($value['id'])) {
                    continue;
                }

                $rows[] = $this->normalizeComment($account, $value, $rootRemoteId);

                foreach ($value['replies']['data'] ?? [] as $reply) {
                    if (is_array($reply) && isset($reply['id'])) {
                        $rows[] = $this->normalizeComment($account, $reply, $rootRemoteId, $value['id']);
                    }
                }

                $repliesNext = $value['replies']['paging']['next'] ?? null;

                if (is_string($repliesNext)) {
                    $rows = [...$rows, ...$this->drainReplies($account, $repliesNext, $rootRemoteId, (string) $value['id'], $pages)];
                }
            }

            $next = $response['paging']['next'] ?? null;

            if (! is_string($next)) {
                break;
            }

            // The next link already carries the cursor, fields and token.
            $url = $next;
            $params = [];
        }

        return $rows;
    }

    /**
     * Get one comment by id, or null when it is deleted or unreadable.
     */
    public function fetchComment(Account $account, string $remoteId): ?array
    {
        $response = Http::get(self::BASE."/{$remoteId}", [
            'fields' => self::COMMENT_FIELDS.',media',
            'access_token' => $this->token($account),
        ]);

        $value = $response->json();

        if ($response->failed() || ! is_array($value) || ! isset($value['id'])) {
            return null;
        }

        $mediaId = isset($value['media']['id']) ? (string) $value['media']['id'] : null;

        return $this->normalizeComment($account, $value, $mediaId);
    }

    protected function webhookSecret(): mixed
    {
        return config('services.instagram.client_secret');
    }

    /**
     * Parse the comments out of Instagram's `entry[].changes[]` payload.
     *
     * Instagram also sends the account's own comments, recognized by the entry
     * id.
     */
    public function parseWebhookPayload(array $payload): array
    {
        $rows = [];

        foreach ($payload['entry'] ?? [] as $entry) {
            if (! is_array($entry)) {
                continue;
            }

            $ownerId = isset($entry['id']) ? (string) $entry['id'] : null;
            $time = $entry['time'] ?? null;

            foreach ($entry['changes'] ?? [] as $change) {
                if (! is_array($change) || ($change['field'] ?? null) !== 'comments') {
                    continue;
                }

                $value = $change['value'] ?? null;

                if (! is_array($value) || ! isset($value['id'])) {
                    continue;
                }

                $mediaId = isset($value['media']['id']) ? (string) $value['media']['id'] : null;
                $authorId = isset($value['from']['id']) ? (string) $value['from']['id'] : null;

                $rows[] = [
                    'social' => 'instagram',
                    'remote_comment_id' => (string) $value['id'],
                    'remote_parent_id' => isset($value['parent_id']) ? (string) $value['parent_id'] : null,
                    'remote_post_id' => $mediaId,
                    'target_id' => $mediaId,
                    'remote_author_id' => $authorId,
                    'author_username' => $value['from']['username'] ?? null,
                    'author_name' => null,
                    'author_avatar' => null,
                    'content' => $value['text'] ?? null,
                    'permalink' => null,
                    'is_owned_by_me' => $ownerId !== null && $authorId === $ownerId,
                    'remote_created_at' => $this->timestamp($time),
                    'root_owner_id' => $ownerId,
                    'metadata' => array_filter([
                        'media_product_type' => $value['media']['media_product_type'] ?? null,
                    ], fn ($v) => $v !== null),
                ];
            }
        }

        return $rows;
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function drainReplies(Account $account, string $next, ?string $mediaId, string $parentId, int $maxPages): array
    {
        $rows = [];

        for ($page = 0; $page < $maxPages && is_string($next); $page++) {
            $response = Http::get($next)->throw()->json();

            foreach ($response['data'] ?? [] as $reply) {
                if (is_array($reply) && isset($reply['id'])) {
                    $rows[] = $this->normalizeComment($account, $reply, $mediaId, $parentId);
                }
            }

            $next = $response['paging']['next'] ?? null;
        }

        return $rows;
    }

    /**
     * @param  array<string, mixed>  $value
     * @return array<string, mixed>
     */
    private function normalizeComment(Account $account, array $value, ?string $mediaId, ?string $fallbackParentId = null): array
    {
        $authorId = isset($value['from']['id']) ? (string) $value['from']['id'] : null;

        return [
            'social' => 'instagram',
            'remote_comment_id' => (string) $value['id'],
            'remote_parent_id' => isset($value['parent_id']) ? (string) $value['parent_id'] : $fallbackParentId,
            'remote_post_id' => $mediaId,
            'target_id' => null,
            'remote_author_id' => $authorId,
            'author_username' => $value['username'] ?? ($value['from']['username'] ?? null),
            'author_name' => null,
            'author_avatar' => null,
            'content' => $value['text'] ?? null,
            'permalink' => null,
            'is_owned_by_me' => $authorId !== null && $authorId === $account->sid,
            'remote_created_at' => $value['timestamp'] ?? null,
            'root_owner_id' => $account->sid,
            'metadata' => [],
        ];
    }

    /**
     * Meta sends seconds or milliseconds.
     */
    private function timestamp(mixed $time): ?string
    {
        if (! is_numeric($time)) {
            return null;
        }

        $time = (int) $time;

        if ($time > 9_999_999_999) {
            $time = intdiv($time, 1000);
        }

        return Carbon::createFromTimestamp($time)->toIso8601String();
    }

    private function token(Account $account): string
    {
        $session = json_decode($account->session, true);

        return $session['access_token'];
    }
}
