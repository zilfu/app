<?php

namespace App\Services\Comments;

use App\Models\Account;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class UnsubscribeCommentWebhooks
{
    /**
     * Runs after the account is deleted, while its token is still in memory.
     */
    public function handle(Account $account): void
    {
        if (! in_array($account->social, ['facebook', 'instagram'], true)) {
            return;
        }

        // Best effort: notifications for an account that no longer exists are
        // handled anyway.
        app(CommentWebhookLock::class)->run($account, fn () => $this->unsubscribe($account));
    }

    private function unsubscribe(Account $account): void
    {
        // The subscription belongs to the platform identity, which another
        // workspace may still use.
        if (Account::query()->where('social', $account->social)->where('sid', $account->sid)->exists()) {
            return;
        }

        $token = json_decode($account->session ?? '', true)['access_token'] ?? null;

        if (! is_string($token) || $token === '') {
            return;
        }

        $url = $account->social === 'facebook'
            ? "https://graph.facebook.com/v22.0/{$account->sid}/subscribed_apps"
            : 'https://graph.instagram.com/v22.0/me/subscribed_apps';

        try {
            $response = Http::asForm()->connectTimeout(3)->timeout(5)->delete($url, ['access_token' => $token]);

            if ($response->successful() && $response->json('success') === true) {
                return;
            }

            $status = $response->status();
        } catch (ConnectionException) {
            $status = null;
        }

        // A revoked token or an outage must not prevent disconnecting. The
        // response isn't logged, because it can contain credentials.
        Log::info('Comment webhook unsubscribe failed', [
            'social' => $account->social,
            'account_id' => $account->id,
            'status' => $status,
        ]);
    }
}
