<?php

namespace App\Contracts;

use App\Models\Account;

/**
 * For comment drivers that can fetch several conversations at once.
 */
interface BatchCommentDriver extends CommentDriver
{
    /**
     * @param  array<int|string, string>  $rootRemoteIds
     * @return array<int|string, array<int, array<string, mixed>>|\Throwable>
     */
    public function listCommentsBatch(Account $account, array $rootRemoteIds): array;
}
