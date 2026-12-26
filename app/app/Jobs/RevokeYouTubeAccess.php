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
 * Ends Zilfu's access at Google once a YouTube channel has been disconnected.
 *
 * YouTube's developer policies (III.D.2.c) ask for this: deleting our copy of
 * the token leaves the grant standing in the user's Google account. Carries the
 * token rather than the account — the row no longer exists to re-resolve — so
 * the payload is encrypted.
 */
class RevokeYouTubeAccess implements ShouldBeEncrypted, ShouldQueue
{
    use Queueable;

    public int $tries = 5;

    /** @var int[] */
    public array $backoff = [60, 300, 1800, 7200];

    public function __construct(public string $sid, public string $token) {}

    /**
     * Queue a revocation for every YouTube channel among accounts that were
     * just deleted. Load them before the delete: spaces and users remove their
     * accounts through database cascades, which fire no model events.
     *
     * @param  Collection<int, Account>  $accounts
     */
    public static function dispatchForDeleted(Collection $accounts): void
    {
        foreach ($accounts->where('social', 'youtube') as $account) {
            $session = json_decode($account->session ?? '', true);

            // Revoking the refresh token ends the whole grant. The access token
            // does too, but it is usually expired by now and refused.
            $token = $session['refresh_token'] ?? $session['access_token'] ?? null;

            if (is_string($token) && $token !== '') {
                DB::afterCommit(fn () => self::dispatch($account->sid, $token));
            }
        }
    }

    public function handle(): void
    {
        // The grant belongs to the channel, not to a workspace: revoking it
        // would also cut off a channel that was reconnected in the meantime.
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

        // The user already removed access, or the token expired.
        if ($response->status() === 400 && $response->json('error') === 'invalid_token') {
            return;
        }

        $response->throw();
    }
}
