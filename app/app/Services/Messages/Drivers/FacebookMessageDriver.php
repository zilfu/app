<?php

namespace App\Services\Messages\Drivers;

use App\Contracts\MessageDriver;
use App\Enums\AccountCapability;
use App\Models\Account;
use App\Services\Messages\Drivers\Concerns\MetaMessaging;
use App\Services\OAuth\Concerns\DetectsScopeDenial;
use Illuminate\Support\Facades\Http;

class FacebookMessageDriver implements MessageDriver
{
    use DetectsScopeDenial;
    use MetaMessaging;

    private const BASE = 'https://graph.facebook.com/v22.0';

    public function enabled(): bool
    {
        return (bool) config('services.facebook.direct_messages');
    }

    public function parseWebhookPayload(array $payload): array
    {
        return $this->parseMessaging('facebook', $payload);
    }

    /**
     * Messenger's user profile API, answered with the Page token for people
     * who have messaged the Page. It has no handle, only a name.
     */
    public function fetchParticipant(Account $account, string $participantId): ?array
    {
        $response = Http::connectTimeout(3)->timeout(5)->get(self::BASE."/{$participantId}", [
            'fields' => 'name,profile_pic',
            'access_token' => $this->token($account),
        ]);

        if ($response->failed()) {
            return null;
        }

        return [
            'username' => null,
            'name' => $response->json('name'),
            'avatar' => $response->json('profile_pic'),
        ];
    }

    /**
     * A RESPONSE to the person's last message, which Messenger allows only
     * within the standard messaging window. Requires pages_messaging.
     */
    public function sendMessage(Account $account, string $recipientId, string $text): string
    {
        try {
            $response = Http::post(self::BASE."/{$account->sid}/messages", [
                'recipient' => ['id' => $recipientId],
                'messaging_type' => 'RESPONSE',
                'message' => ['text' => $text],
                'access_token' => $this->token($account),
            ])->throw()->json();
        } catch (\Throwable $e) {
            $this->rethrowClosedWindow($e);
            $this->recordScopeDenial($account, AccountCapability::DirectMessages, $e);

            throw $e;
        }

        return (string) $response['message_id'];
    }

    private function token(Account $account): string
    {
        return json_decode($account->session, true)['access_token'];
    }
}
