<?php

namespace App\Services\Messages\Drivers\Concerns;

use App\Exceptions\MessagingWindowClosedException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Carbon;

/**
 * Instagram and Messenger share one webhook shape for messages:
 * entry[].messaging[] with sender, recipient, timestamp and message. The
 * entry id is the connected account, so whichever side isn't it is the
 * person we're talking to. Our own sends come back as echoes (is_echo).
 */
trait MetaMessaging
{
    /** Messenger's and Instagram's "sent outside of allowed window" subcodes. */
    private const WINDOW_CLOSED_SUBCODES = [2018278, 2534022];

    /**
     * @param  array<string, mixed>  $payload
     * @return list<array<string, mixed>>
     */
    protected function parseMessaging(string $social, array $payload): array
    {
        $rows = [];

        foreach ($payload['entry'] ?? [] as $entry) {
            if (! is_array($entry) || ! isset($entry['id'])) {
                continue;
            }

            $ownerId = (string) $entry['id'];

            foreach ($entry['messaging'] ?? [] as $event) {
                $message = is_array($event) ? ($event['message'] ?? null) : null;

                if (! is_array($message) || ! isset($message['mid'])) {
                    continue;
                }

                $senderId = isset($event['sender']['id']) ? (string) $event['sender']['id'] : null;
                $recipientId = isset($event['recipient']['id']) ? (string) $event['recipient']['id'] : null;
                $ownedByMe = ($message['is_echo'] ?? false) === true || $senderId === $ownerId;
                $participantId = $ownedByMe ? $recipientId : $senderId;

                if ($participantId === null || $participantId === '' || $participantId === $ownerId) {
                    continue;
                }

                $rows[] = [
                    'social' => $social,
                    'remote_message_id' => (string) $message['mid'],
                    'owner_id' => $ownerId,
                    'participant_id' => $participantId,
                    'is_owned_by_me' => $ownedByMe,
                    'is_deleted' => ($message['is_deleted'] ?? false) === true,
                    'content' => isset($message['text']) && is_string($message['text']) ? $message['text'] : null,
                    'attachments' => collect($message['attachments'] ?? [])
                        ->map(fn ($attachment) => is_array($attachment) ? ($attachment['type'] ?? null) : null)
                        ->filter(is_string(...))
                        ->values()
                        ->all(),
                    'remote_created_at' => $this->messageTimestamp($event['timestamp'] ?? ($entry['time'] ?? null)),
                ];
            }
        }

        return $rows;
    }

    /**
     * Meta refuses a send outside the messaging window with code 10, the same
     * code it uses for a missing permission, so the subcode has to be checked
     * before the refusal is recorded as a lost scope.
     */
    protected function rethrowClosedWindow(\Throwable $e): void
    {
        if (! $e instanceof RequestException) {
            return;
        }

        $subcode = (int) $e->response->json('error.error_subcode', 0);

        if (in_array($subcode, self::WINDOW_CLOSED_SUBCODES, true)) {
            throw new MessagingWindowClosedException(previous: $e);
        }
    }

    /**
     * Messaging timestamps are epoch milliseconds; tolerate seconds too.
     */
    private function messageTimestamp(mixed $time): ?string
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
}
