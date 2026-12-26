<?php

namespace App\Contracts;

use App\Models\Account;

interface AccountAnalyticsDriver
{
    /**
     * Get account-level metrics, such as followers.
     *
     * Implementations handle their own API failures and return an empty array.
     *
     * @return array<string, int>
     */
    public function fetchAccountMetrics(Account $account): array;
}
