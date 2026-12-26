<?php

namespace App\Contracts;

use App\Models\Account;
use App\Services\Analytics\Metrics\MetricSet;

interface DescribesMetrics
{
    /**
     * Get everything this driver reports for the given account, in display
     * order.
     */
    public function metricSet(Account $account): MetricSet;
}
