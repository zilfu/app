<?php

namespace App\Console\Commands;

use App\Models\Account;
use App\Services\OAuth\OAuthManager;
use Illuminate\Console\Command;

class RefreshOAuthTokens extends Command
{
    protected $signature = 'oauth:refresh {--force}';

    protected $description = 'Refresh OAuth tokens expiring within 3 days';

    public function handle(OAuthManager $manager): int
    {
        $threshold = now()->addDays(3)->toIso8601String();

        /**
         * A disabled platform has no credentials, and a refresh without them
         * could disconnect accounts.
         */
        $accounts = Account::query()
            ->whereIn('social', $manager->enabled())
            ->whereNull('disconnected_at')
            ->get();

        $isDue = fn (?array $session): bool => isset($session['access_token'], $session['expires_at'])
            && ($this->option('force') || $session['expires_at'] <= $threshold);

        $refreshed = 0;

        foreach ($accounts as $account) {
            try {
                $refreshed += $manager->renew($account, $isDue) ? 1 : 0;
            } catch (\Throwable $e) {
                $this->error("Failed to refresh account {$account->id}: {$e->getMessage()}");
            }
        }

        $this->info("Refreshed {$refreshed} token(s).");

        return self::SUCCESS;
    }
}
