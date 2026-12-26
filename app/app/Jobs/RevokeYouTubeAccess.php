<?php

namespace App\Jobs;

use App\Models\Account;
use Illuminate\Contracts\Queue\ShouldBeEncrypted;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

/**
 * Revokes Zilfu's access at Google after a YouTube channel is disconnected, as
 * YouTube's policies require.
 *
 * The row is gone, so the job carries the token and is encrypted.
 */
class RevokeYouTubeAccess implements ShouldBeEncrypted, ShouldQueue
{
    use Queueable;

    public int $tries = 5;

    /** @var int[] */
    public array $backoff = [60, 300, 1800, 7200];

    public function __construct(public string $sid, public string $token) {}

    /**
     * Queue a revocation for every YouTube channel among deleted accounts.
     *
     * Load them before deleting a space or user, because database cascades fire
     * no model events.
     *
     * @param  Collection<int, Account>  $accounts
     */
    public static function dispatchForDeleted(Collection $accounts): void
    {
        foreach ($accounts->where('social', 'youtube') as $account) {
            $session = json_decode($account->session ?? '', true);

            // The refresh token ends the whole grant, while the access token
            // has usually expired.
            $token = $session['refresh_token'] ?? $session['access_token'] ?? null;

            if (is_string($token) && $token !== '') {
                DB::afterCommit(fn () => self::dispatch($account->sid, $token));
            }
        }
    }

    public function handle(): void
    {
        // Revoking would also cut off a channel that was connected again.
        $stillConnected = Account::query()
            ->where('social', 'youtube')
            ->where('sid', $this->sid)
            ->whereNull('disconnected_at')
            ->exists();

        if ($stillConnected) {
            return;
        }

        $response = Http::asForm()
            ->connectTimeout(3)
            ->timeout(10)
            ->post('https://oauth2.googleapis.com/revoke', ['token' => $this->token]);

        // The user already removed the access, or the token expired.
        if ($response->status() === 400 && $response->json('error') === 'invalid_token') {
            return;
        }

        $response->throw();
    }
}
