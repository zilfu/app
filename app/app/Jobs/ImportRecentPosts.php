<?php

namespace App\Jobs;

use App\Actions\ImportPost;
use App\Exceptions\OAuthRefreshException;
use App\Jobs\Middleware\IdentifyUser;
use App\Models\Account;
use App\Services\Concerns\DetectsMetaTokenRevocation;
use App\Services\Import\ImportManager;
use App\Services\OAuth\OAuthManager;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Queue\Middleware\WithoutOverlapping;
use Illuminate\Support\Facades\Log;

class ImportRecentPosts implements ShouldQueue
{
    use DetectsMetaTokenRevocation;
    use Queueable;

    public int $tries = 3;

    /** @var int[] */
    public array $backoff = [60, 300, 900];

    public function __construct(public Account $account)
    {
        $this->onQueue('sync');
    }

    /** @return array<int, object> */
    public function middleware(): array
    {
        return [
            new IdentifyUser($this->account->space?->user_id),
            (new WithoutOverlapping("account:{$this->account->id}"))
                ->dontRelease()
                ->expireAfter(3600),
        ];
    }

    /**
     * A token can be revoked before it expires. The import is then the first
     * call to fail, so ask the user to reconnect instead of retrying.
     */
    public function handle(ImportManager $imports, OAuthManager $oauth, ImportPost $action): void
    {
        // A platform without OAuth keys is skipped, including the jobs that
        // were already queued.
        if (! $oauth->isEnabled($this->account->social)) {
            return;
        }

        try {
            $oauth->ensureFreshToken($this->account);
        } catch (OAuthRefreshException $e) {
            if (! $e->requiresReconnect) {
                report($e);
            }

            return;
        }

        try {
            $posts = $imports->driver($this->account->social)->recent(
                $this->account,
                config('import.window_days', 15),
            );
        } catch (\Throwable $e) {
            if ($this->isTokenRevoked($e)) {
                $this->account->update(['disconnected_at' => now()]);

                Log::warning('Post import: access token revoked, account flagged for reconnection', [
                    'account_id' => $this->account->id,
                    'social' => $this->account->social,
                ]);

                return;
            }

            // Not retried, because the import runs again every day and loses
            // nothing.
            Log::warning('Post import failed', [
                'account_id' => $this->account->id,
                'social' => $this->account->social,
                'reason' => $e->getMessage(),
            ]);

            return;
        }

        $action->importMany($this->account, $posts);
    }
}
