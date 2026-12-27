<?php

namespace App\Console\Commands;

use App\Jobs\FetchPostAnalytics;
use App\Services\Analytics\AnalyticsManager;
use App\Services\OAuth\OAuthManager;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;

class FetchPostAnalyticsCommand extends Command
{
    protected $signature = 'analytics:fetch';

    protected $description = 'Dispatch analytics jobs for all connected accounts';

    public function handle(AnalyticsManager $manager, OAuthManager $oauth): int
    {
        $accounts = $oauth->connectedAccounts($manager->supported());

        foreach ($accounts as $account) {
            FetchPostAnalytics::dispatch($account);
        }

        Cache::put('analytics:last_fetched_at', now());

        $this->info("Dispatched {$accounts->count()} analytics job(s).");

        return self::SUCCESS;
    }
}
