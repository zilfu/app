<?php

namespace App\Services\Messages\Drivers;

use App\Contracts\MessageDriver;
use App\Enums\AccountCapability;
use App\Models\Account;
use App\Services\Messages\Drivers\Concerns\MetaMessaging;
use App\Services\OAuth\Concerns\DetectsScopeDenial;
use Illuminate\Support\Facades\Http;

class InstagramMessageDriver implements MessageDriver
{
    use DetectsScopeDenial;
    use MetaMessaging;

    private const BASE = 'https://graph.instagram.com/v22.0';

    public function enabled(): bool
    {
        return (bool) config('services.instagram.direct_messages');
    }

    public function parseWebhookPayload(array $payload): array
    {
        return $this->parseMessaging('instagram', $payload);
    }

    /**
     * Instagram's user profile API. It answers only for people who have
     * messaged the account, which is everyone we ask about.
     */
    public function fetchParticipant(Account $account, string $participantId): ?array
    {
        $response = Http::connectTimeout(3)->timeout(5)->get(self::BASE."/{$participantId}", [
            'fields' => 'name,username,profile_pic',
            'access_token' => $this->token($account),
        ]);

        if ($response->failed()) {
            return null;
        }

        return [
            'username' => $response->json('username'),
            'name' => $response->json('name'),
            'avatar' => $response->json('profile_pic'),
        ];
    }

    /**
     * Requires instagram_business_manage_messages, and Instagram accepts it
     * only within the window after the person's last message.
     */
    public function sendMessage(Account $account, string $recipientId, string $text): string
    {
        try {
            $response = Http::post(self::BASE.'/me/messages', [
                'recipient' => ['id' => $recipientId],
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
