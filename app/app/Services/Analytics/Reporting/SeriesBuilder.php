<?php

namespace App\Services\Analytics\Reporting;

use App\Enums\Analytics\CollectionState;
use App\Enums\Analytics\MetricAccumulation;
use App\Models\Account;
use App\Models\Post;
use App\Services\Analytics\Metrics\MetricDefinition;
use App\Services\Analytics\Metrics\MetricSet;
use Carbon\Carbon;

/**
 * The daily series for one account.
 *
 * Each day holds the current totals of the posts published that day, so it is a
 * view by publish date, not a trend of daily activity.
 */
class SeriesBuilder
{
    public const BASIS = 'published_cohort';

    /** Every value is a lifetime counter: a day can only grow. */
    public const VALUES_LIFETIME = 'lifetime_to_date';

    /** Every value is a platform-supplied rolling window: a day can fall. */
    public const VALUES_ROLLING = 'rolling_window';

    public const VALUES_MIXED = 'mixed';

    public const NOTE_LIFETIME = 'Each day totals the all-time performance of the posts published that day, so a day keeps growing as its posts keep earning results.';

    public const NOTE_ROLLING = 'Each day totals how the posts published that day are performing over the platform\'s rolling %s, so a day can fall as its posts age out of that window.';

    public const NOTE_MIXED = 'Each day totals the current performance of the posts published that day. This platform does not report every metric the same way — some are lifetime counters that only grow, others are rolling windows that fall as posts age out — so read a day\'s rise or fall per metric.';

    public function __construct(private readonly CollectionStatus $collection) {}

    /**
     * Describe how the series values accumulate, based on the metrics the chart
     * plots.
     *
     * @return array{values: string, note: string}
     */
    public function accumulation(MetricSet $set): array
    {
        $metrics = $set->chartableMetrics();

        $accumulations = array_values(array_unique(array_map(
            fn (MetricDefinition $metric): MetricAccumulation => $metric->accumulation,
            $metrics,
        ), SORT_REGULAR));

        if ($accumulations === [MetricAccumulation::Windowed]) {
            return [
                'values' => self::VALUES_ROLLING,
                'note' => sprintf(self::NOTE_ROLLING, $this->windowLabel($metrics)),
            ];
        }

        if ($accumulations === [] || $accumulations === [MetricAccumulation::Cumulative]) {
            return ['values' => self::VALUES_LIFETIME, 'note' => self::NOTE_LIFETIME];
        }

        return ['values' => self::VALUES_MIXED, 'note' => self::NOTE_MIXED];
    }

    /**
     * Get the length of the rolling window, when all the windowed metrics share
     * one.
     *
     * @param  list<MetricDefinition>  $metrics
     */
    private function windowLabel(array $metrics): string
    {
        $windows = array_values(array_unique(array_filter(
            array_map(fn (MetricDefinition $metric): ?int => $metric->windowDays, $metrics),
            fn (?int $days): bool => $days !== null,
        )));

        return count($windows) === 1 ? sprintf('%d-day window', $windows[0]) : 'reporting window';
    }

    /**
     * Build one point per day, in the organization timezone.
     *
     * Days without posts, and metrics that can't be trusted, are null rather
     * than zero. Each step starts from the day's own start, because some
     * timezones skip midnight when their clocks change.
     *
     * @return array{basis: string, values: string, note: string, interval: string, timezone: string, metrics: list<string>, points: list<array{date: string, posts: int, values: array<string, int|null>|null}>}
     */
    public function build(Account $account, MetricSet $set, Carbon $from, Carbon $to, string $timezone, CollectionState $state): array
    {
        $keys = array_map(
            fn ($metric): string => $metric->key,
            $set->chartableMetrics(),
        );

        $trusted = array_values(array_filter(
            $keys,
            fn (string $key): bool => $this->collection->forMetric($account, $key, $state)['status']->servesValue(),
        ));

        $blank = [];

        foreach ($keys as $key) {
            $blank[$key] = in_array($key, $trusted, true) ? 0 : null;
        }

        $posts = Post::query()
            ->where('account_id', $account->id)
            ->analyticsEligible()
            ->publishedBetween($from, $to)
            ->get(['id', 'published_at', 'analytics']);

        $buckets = [];

        foreach ($posts as $post) {
            $date = $post->published_at->copy()->setTimezone($timezone)->toDateString();

            $buckets[$date] ??= ['posts' => 0, 'values' => $blank];
            $buckets[$date]['posts']++;

            foreach ($trusted as $key) {
                $buckets[$date]['values'][$key] += $set->value($key, $post->analytics);
            }
        }

        $points = [];
        $cursor = $from->copy()->setTimezone($timezone)->startOfDay();
        $last = $to->copy()->setTimezone($timezone)->toDateString();

        while ($cursor->toDateString() <= $last) {
            $date = $cursor->toDateString();
            $bucket = $buckets[$date] ?? null;

            $points[] = [
                'date' => $date,
                'posts' => $bucket['posts'] ?? 0,
                'values' => $bucket['values'] ?? null,
            ];

            $cursor->addDay()->startOfDay();
        }

        return [
            'basis' => self::BASIS,
            ...$this->accumulation($set),
            'interval' => 'day',
            'timezone' => $timezone,
            'metrics' => $keys,
            'points' => $points,
        ];
    }
}
