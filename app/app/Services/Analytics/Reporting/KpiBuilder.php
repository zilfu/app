<?php

namespace App\Services\Analytics\Reporting;

use App\Enums\Analytics\CollectionState;
use App\Enums\Analytics\MetricAccumulation;
use App\Enums\Analytics\MetricScope;
use App\Enums\Analytics\MetricStatus;
use App\Enums\Analytics\MetricUnit;
use App\Models\Account;
use App\Models\Post;
use App\Services\Analytics\Metrics\MetricSet;
use App\Services\Analytics\Metrics\RateDefinition;
use Illuminate\Support\Collection;

/**
 * Builds the totals, rates and period-over-period changes for one account.
 */
class KpiBuilder
{
    public function __construct(private readonly CollectionStatus $collection) {}

    /**
     * Get one entry per headline metric, with the previous period alongside.
     *
     * Metrics reported over a rolling window have no comparison: see
     * `differenceable()`.
     *
     * @param  Collection<int, Post>  $posts
     * @param  Collection<int, Post>  $previousPosts
     * @return list<array{key: string, label: string, unit: string, value: int|null, previous: int|null, change_pct: float|null, change_unit: string, status: string, reason: string|null, remedy: string|null}>
     */
    public function totals(
        Account $account,
        MetricSet $set,
        Collection $posts,
        Collection $previousPosts,
        CollectionState $state,
    ): array {
        $totals = [];

        foreach ($set->headlineMetrics() as $metric) {
            $health = $this->collection->forMetric($account, $metric->key, $state);
            $usable = $health['status']->servesValue();
            $comparable = $usable && $this->differenceable($set, [$metric->key]);

            $value = $usable ? $this->sum($posts, $set, $metric->key) : null;
            $previous = $comparable ? $this->sum($previousPosts, $set, $metric->key) : null;

            $totals[] = [
                'key' => $metric->key,
                'label' => $metric->label,
                'unit' => $metric->unit->value,
                'value' => $value,
                'previous' => $previous,
                'change_pct' => $this->percentChange($value, $previous),
                'change_unit' => 'percent',
                'status' => $health['status']->value,
                'reason' => $health['reason'],
                'remedy' => $health['remedy'],
            ];
        }

        return $totals;
    }

    /**
     * Get the account's interaction total.
     *
     * `native` says whether the platform publishes a total of its own, whatever
     * the range. `source` and `components` describe how this range was scored,
     * and a `mixed` source means the components don't add up to the total.
     *
     * @param  Collection<int, Post>  $posts
     * @param  Collection<int, Post>  $previousPosts
     * @return array{key: string, label: string, definition: string, native: bool, source: string, components: list<string>, value: int|null, previous: int|null, change_pct: float|null, change_unit: string, status: string, reason: string|null, remedy: string|null}
     */
    public function interactions(
        Account $account,
        MetricSet $set,
        Collection $posts,
        Collection $previousPosts,
        CollectionState $state,
    ): array {
        $health = $this->worstComponentHealth($account, $set->interactionsHealthKeys(), $state);
        $usable = $health['status']->servesValue();
        $comparable = $usable && $this->differenceable($set, $set->interactionsHealthKeys());

        $value = $usable ? $posts->sum(fn (Post $post): int => $set->interactionsFor($post->analytics)) : null;
        $previous = $comparable ? $previousPosts->sum(fn (Post $post): int => $set->interactionsFor($post->analytics)) : null;

        $scored = $this->scoredKeys($set, $posts);

        return [
            'key' => RateDefinition::INTERACTIONS,
            'label' => $set->interactions->label,
            'definition' => $set->interactions->definition,
            'native' => $set->interactions->isNative(),
            'source' => $this->sourceFor($set, $posts),
            'components' => $scored === [] ? $set->interactionsHealthKeys() : $scored,
            'value' => $value,
            'previous' => $previous,
            'change_pct' => $this->percentChange($value, $previous),
            'change_unit' => 'percent',
            'status' => $health['status']->value,
            'reason' => $health['reason'],
            'remedy' => $health['remedy'],
        ];
    }

    /**
     * Get the declared rates, pooled across the period and averaged per post.
     *
     * Pooled is the headline, so one far-reaching post isn't outvoted by
     * several tiny ones. Published benchmarks usually quote the average.
     *
     * Rates keep their comparison on rolling-window platforms, because both
     * operands shrink together.
     *
     * @param  Collection<int, Post>  $posts
     * @param  Collection<int, Post>  $previousPosts
     * @return list<array{key: string, label: string, definition: string, numerator_key: string, denominator_key: string, denominator_label: string|null, denominator_unit: string|null, basis: string, value: float|null, per_post_mean: float|null, previous: float|null, change_pp: float|null, change_unit: string, status: string, reason: string|null, remedy: string|null}>
     */
    public function rates(
        Account $account,
        MetricSet $set,
        Collection $posts,
        Collection $previousPosts,
        CollectionState $state,
    ): array {
        $rates = [];

        foreach ($set->rates as $rate) {
            $denominator = $set->rateDenominator($rate);

            $keys = $rate->numeratorIsInteractions()
                ? [...$set->interactionsHealthKeys(), $rate->denominatorKey]
                : [$rate->numeratorKey, $rate->denominatorKey];

            $health = $this->worstComponentHealth($account, $keys, $state);
            $usable = $health['status']->servesValue();

            $value = $usable ? $this->pooledRate($posts, $set, $rate) : null;
            $previous = $usable ? $this->pooledRate($previousPosts, $set, $rate) : null;

            $rates[] = [
                'key' => $rate->key,
                'label' => $rate->label,
                'definition' => $rate->definition,
                'numerator_key' => $rate->numeratorKey,
                'denominator_key' => $rate->denominatorKey,
                'denominator_label' => $denominator?->label,
                'denominator_unit' => $denominator?->unit->value ?? MetricUnit::Events->value,
                'basis' => 'pooled',
                'value' => $value,
                'per_post_mean' => $usable ? $this->meanRate($posts, $set, $rate) : null,
                'previous' => $previous,
                'change_pp' => $value === null || $previous === null ? null : round($value - $previous, 2),
                'change_unit' => 'percentage_points',
                'status' => $health['status']->value,
                'reason' => $health['reason'],
                'remedy' => $health['remedy'],
            ];
        }

        return $rates;
    }

    /**
     * @param  Collection<int, Post>  $posts
     */
    private function sum(Collection $posts, MetricSet $set, string $key): int
    {
        return (int) $posts->sum(fn (Post $post): int => $set->value($key, $post->analytics));
    }

    /**
     * Get the keys that the range's posts were scored from, in catalogue order.
     *
     * This is a union: with a `mixed` source, adding the keys up would count
     * some engagement twice.
     *
     * @param  Collection<int, Post>  $posts
     * @return list<string>
     */
    private function scoredKeys(MetricSet $set, Collection $posts): array
    {
        $scored = [];

        foreach ($posts as $post) {
            foreach (array_keys($set->interactionComponents($post->analytics)) as $key) {
                $scored[$key] = true;
            }
        }

        return array_values(array_filter(
            $set->interactionsHealthKeys(),
            fn (string $key): bool => isset($scored[$key]),
        ));
    }

    /**
     * Get whether the range's score is the platform's own figure, summed here,
     * or a mix of both.
     *
     * @param  Collection<int, Post>  $posts
     */
    private function sourceFor(MetricSet $set, Collection $posts): string
    {
        $sources = $posts
            ->map(fn (Post $post): string => $set->scoredSource($post->analytics))
            ->unique()
            ->values()
            ->all();

        if ($sources === []) {
            return $set->interactions->source();
        }

        return count($sources) === 1 ? $sources[0] : 'mixed';
    }

    /**
     * Determine if two periods of a figure can be compared.
     *
     * Only lifetime counters can. With rolling counters the difference would
     * measure the window moving, not the audience changing.
     *
     * @param  list<string>  $keys
     */
    private function differenceable(MetricSet $set, array $keys): bool
    {
        foreach ($keys as $key) {
            if ($set->find($key, MetricScope::Post)?->accumulation === MetricAccumulation::Windowed) {
                return false;
            }
        }

        return true;
    }

    /**
     * @param  Collection<int, Post>  $posts
     */
    private function numeratorFor(Collection $posts, MetricSet $set, RateDefinition $rate): int
    {
        return $rate->numeratorIsInteractions()
            ? (int) $posts->sum(fn (Post $post): int => $set->interactionsFor($post->analytics))
            : $this->sum($posts, $set, $rate->numeratorKey);
    }

    /**
     * @param  Collection<int, Post>  $posts
     */
    private function pooledRate(Collection $posts, MetricSet $set, RateDefinition $rate): ?float
    {
        $denominator = $this->sum($posts, $set, $rate->denominatorKey);

        if ($denominator <= 0) {
            return null;
        }

        return round(($this->numeratorFor($posts, $set, $rate) / $denominator) * 100, 2);
    }

    /**
     * Get the mean of each post's own rate, skipping posts without an audience.
     *
     * @param  Collection<int, Post>  $posts
     */
    private function meanRate(Collection $posts, MetricSet $set, RateDefinition $rate): ?float
    {
        $rates = $posts
            ->map(function (Post $post) use ($set, $rate): ?float {
                $denominator = $set->value($rate->denominatorKey, $post->analytics);

                if ($denominator <= 0) {
                    return null;
                }

                $numerator = $rate->numeratorIsInteractions()
                    ? $set->interactionsFor($post->analytics)
                    : $set->value($rate->numeratorKey, $post->analytics);

                return ($numerator / $denominator) * 100;
            })
            ->filter(fn (?float $rate): bool => $rate !== null);

        return $rates->isEmpty() ? null : round($rates->avg(), 2);
    }

    private function percentChange(?int $current, ?int $previous): ?float
    {
        if ($current === null || $previous === null || $previous <= 0) {
            return null;
        }

        return round((($current - $previous) / $previous) * 100, 1);
    }

    /**
     * @param  list<string>  $keys
     * @return array{status: MetricStatus, reason: string|null, remedy: string|null}
     */
    private function worstComponentHealth(Account $account, array $keys, CollectionState $state): array
    {
        foreach ($keys as $key) {
            $health = $this->collection->forMetric($account, $key, $state);

            if ($health['status'] !== MetricStatus::Ok) {
                return $health;
            }
        }

        return ['status' => MetricStatus::Ok, 'reason' => null, 'remedy' => null];
    }
}
