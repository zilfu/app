<?php

namespace App\Services\Analytics;

use App\Models\Account;
use App\Models\MetricSnapshot;
use App\Services\Analytics\Metrics\MetricSet;
use Carbon\Carbon;

/**
 * Insights for a single account, scored by that account's own metric catalogue.
 */
class AnalyticsInsights
{
    /**
     * Get the daily account-level metrics from this account's snapshots.
     *
     * The window is compared as local date strings because `date` is a DATE
     * column.
     *
     * @return array{supported: bool, metrics: list<string>, points: list<array{date: string, values: array<string, int>}>}
     */
    public function audienceSeries(Account $account, MetricSet $set, Carbon $from, Carbon $to): array
    {
        $declared = array_map(
            fn ($metric): string => $metric->key,
            $set->accountMetrics(),
        );

        if ($declared === []) {
            return ['supported' => false, 'metrics' => [], 'points' => []];
        }

        $snapshots = MetricSnapshot::query()
            ->where('subject_type', (new Account)->getMorphClass())
            ->where('subject_id', $account->id)
            ->whereDate('date', '>=', $from->toDateString())
            ->whereDate('date', '<=', $to->toDateString())
            ->orderBy('date')
            ->get();

        $points = [];
        $seen = [];

        foreach ($snapshots as $snapshot) {
            $values = [];

            foreach ($declared as $key) {
                if (isset($snapshot->metrics[$key])) {
                    $values[$key] = (int) $snapshot->metrics[$key];
                    $seen[$key] = true;
                }
            }

            if ($values === []) {
                continue;
            }

            $points[] = [
                'date' => $snapshot->date->toDateString(),
                'values' => $values,
            ];
        }

        return [
            'supported' => true,
            'metrics' => array_values(array_filter($declared, fn (string $key): bool => isset($seen[$key]))),
            'points' => $points,
        ];
    }
}
