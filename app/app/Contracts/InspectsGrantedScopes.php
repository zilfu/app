<?php

namespace App\Contracts;

use App\Models\Account;

/**
 * An OAuth driver that can check what an existing token may do.
 *
 * Threads can't, so DetectsScopeDenial learns it from failed calls.
 */
interface InspectsGrantedScopes
{
    /**
     * Get what the account's token can and can't do.
     *
     * `granted` must be complete or null, because every scope missing from it
     * counts as denied. A driver that can only check one scope reports it under
     * `denied`.
     *
     * @return array{granted: list<string>|null, denied: list<string>}
     */
    public function inspectScopes(Account $account): array;
}
