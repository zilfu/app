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
 * Revokes Zilfu's access at Google after an account is disconnected, as Google's
 * policies require.
 *
 * The row is gone, so the job carries the token and is encrypted.
 */
abstract class RevokeGoogleAccess implements ShouldBeEncrypted, ShouldQueue
{
    use Queueable;

    /**
     * The networks that are connected through Google.
     *
     * @var list<string>
     */
    public const SOCIALS = ['youtube', 'google_business'];

    public int $tries = 5;

    /** @var int[] */
    public array $backoff = [60, 300, 1800, 7200];

    public string $token;

    /**
     * Queue a revocation for every Google account among deleted accounts.
     *
     * Load them before deleting a space or user, because database cascades fire
     * no model events.
     *
     * @param  Collection<int, Account>  $accounts
     */
    public static function dispatchForDeleted(Collection $accounts): void
    {
        foreach ($accounts->whereIn('social', self::SOCIALS) as $account) {
            $session = json_decode($account->session ?? '', true);

            // The refresh token ends the whole grant, while the access token
            // has usually expired.
            $token = $session['refresh_token'] ?? $session['access_token'] ?? null;

            if (! is_string($token) || $token === '') {
                continue;
            }

            $job = $account->social === 'youtube'
                ? new RevokeYouTubeAccess($account->sid, $token)
                : new RevokeGoogleBusinessAccess((string) ($session['login'] ?? ''), $token);

            DB::afterCommit(fn () => dispatch($job));
        }
    }

    /**
     * Determine if another account still needs this access, which revoking would
     * cut off too.
     */
    abstract protected function stillNeeded(): bool;

    public function handle(): void
    {
        if ($this->stillNeeded()) {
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
