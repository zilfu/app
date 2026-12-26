<?php

namespace App\Services\Comments;

use App\Models\Account;
use Closure;
use Illuminate\Support\Facades\Cache;

class CommentWebhookLock
{
    /**
     * Run one webhook change at a time per platform identity, which several
     * connections can share.
     */
    public function run(Account $account, Closure $callback): bool
    {
        // Longer than the five-second timeout of each request made under the
        // lock.
        return Cache::lock("comment-webhooks:{$account->social}:{$account->sid}", 30)
            ->get(function () use ($callback): bool {
                $callback();

                return true;
            });
    }
}
