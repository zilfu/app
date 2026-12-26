<?php

namespace App\Console\Commands;

use App\Jobs\SyncAccountComments;
use App\Models\Account;
use App\Services\Comments\CommentManager;
use App\Services\OAuth\OAuthManager;
use Illuminate\Console\Command;

class SyncInboxCommentsCommand extends Command
{
    protected $signature = 'inbox:sync';

    protected $description = 'Reconcile inbox comments for comment-capable accounts (webhook backstop)';

    public function handle(CommentManager $manager, OAuthManager $oauth): int
    {
        // Accounts without the comment scopes are included, because the denial
        // they get is what raises their reconnect prompt. Disabled platforms
        // are left out.
        $accounts = Account::query()
            ->whereNull('disconnected_at')
            ->whereIn('social', array_intersect($manager->supported(), $oauth->enabled()))
            ->get();

        foreach ($accounts as $account) {
            SyncAccountComments::dispatch($account);
        }

        $this->info("Dispatched {$accounts->count()} inbox sync job(s).");

        return self::SUCCESS;
    }
}
