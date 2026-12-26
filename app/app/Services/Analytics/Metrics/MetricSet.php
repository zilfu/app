<?php

namespace App\Services\Analytics\Metrics;

use App\Enums\Analytics\MetricRole;
use App\Enums\Analytics\MetricScope;

/**
 * Everything one platform reports for one account, in display order.
 *
 * Built per account rather than per social, because LinkedIn organizations and
 * member profiles report different metrics.
 */
class MetricSet
{
    /**
     * @param  list<MetricDefinition>  $metrics
     * @param  list<RateDefinition>  $rates
     */
    public function __construct(
        public readonly string $social,
        public readonly array $metrics,
        public readonly InteractionsDefinition $interactions,
        public readonly array $rates = [],
    ) {}

    /**
     * @return list<MetricDefinition>
     */
    public function postMetrics(): array
    {
        return array_values(array_filter(
            $this->metrics,
            fn (MetricDefinition $metric): bool => $metric->scope === MetricScope::Post,
        ));
    }

    /**
     * @return list<MetricDefinition>
     */
    public function accountMetrics(): array
    {
        return array_values(array_filter(
            $this->metrics,
            fn (MetricDefinition $metric): bool => $metric->scope === MetricScope::Account,
        ));
    }

    /**
     * Get the post metrics that earn a KPI card, in declaration order.
     *
     * @return list<MetricDefinition>
     */
    public function headlineMetrics(): array
    {
        return array_values(array_filter(
            $this->postMetrics(),
            fn (MetricDefinition $metric): bool => $metric->headline,
        ));
    }

    /**
     * @return list<MetricDefinition>
     */
    public function chartableMetrics(): array
    {
        return array_values(array_filter(
            $this->postMetrics(),
            fn (MetricDefinition $metric): bool => $metric->chartable,
        ));
    }

    /**
     * Get a metric by key, optionally narrowed to one scope.
     *
     * Facebook declares `likes` at both scopes, so pass MetricScope::Account
     * for anything that describes an account snapshot.
     */
    public function find(string $key, ?MetricScope $scope = null): ?MetricDefinition
    {
        foreach ($this->metrics as $metric) {
            if ($metric->key !== $key) {
                continue;
            }

            if ($scope === null || $metric->scope === $scope) {
                return $metric;
            }
        }

        return null;
    }

    public function has(string $key, ?MetricScope $scope = null): bool
    {
        return $this->find($key, $scope) !== null;
    }

    /**
     * Get the metric a rate divides by.
     *
     * This can differ from the headline metric: Instagram headlines `views` but
     * divides by `reach`.
     */
    public function rateDenominator(RateDefinition $rate): ?MetricDefinition
    {
        return $this->find($rate->denominatorKey, MetricScope::Post);
    }

    /**
     * Get the metric the audience figures divide by, or null when the platform
     * reports none.
     */
    public function audienceMetric(): ?MetricDefinition
    {
        foreach ($this->postMetrics() as $metric) {
            if ($metric->role === MetricRole::Audience && $metric->headline) {
                return $metric;
            }
        }

        return null;
    }

    /**
     * Determine if this account can report a follower history at all.
     */
    public function supportsAudienceHistory(): bool
    {
        return $this->accountMetrics() !== [];
    }

    /**
     * Get every declared key, without duplicates.
     *
     * @return list<string>
     */
    public function keys(): array
    {
        return array_values(array_unique(
            array_map(fn (MetricDefinition $metric): string => $metric->key, $this->metrics),
        ));
    }

    /**
     * @return list<string>
     */
    public function postKeys(): array
    {
        return array_map(fn (MetricDefinition $metric): string => $metric->key, $this->postMetrics());
    }

    /**
     * @return list<string>
     */
    public function accountKeys(): array
    {
        return array_map(fn (MetricDefinition $metric): string => $metric->key, $this->accountMetrics());
    }

    /**
     * Get the interaction score for one post's stored metrics.
     *
     * Missing keys count as zero so a post can always be ranked. Metric health
     * decides whether the total is fit to display.
     *
     * @param  array<string, int|float|string>|null  $analytics
     */
    public function interactionsFor(?array $analytics): int
    {
        if ($analytics === null) {
            return 0;
        }

        $total = 0;

        foreach ($this->scoringKeys($analytics) as $key) {
            $total += (int) ($analytics[$key] ?? 0);
        }

        return $total;
    }

    /**
     * Get every key the interaction score may be built from, including the
     * fallback parts of a native total.
     *
     * @return list<string>
     */
    public function interactionsHealthKeys(): array
    {
        return array_values(array_unique([
            ...$this->interactions->components,
            ...$this->interactions->fallbackKeys,
        ]));
    }

    /**
     * Get the keys that this post was actually scored from.
     *
     * @param  array<string, int|float|string>|null  $analytics
     * @return array<string, int>
     */
    public function interactionComponents(?array $analytics): array
    {
        $components = [];

        foreach ($this->scoringKeys($analytics) as $key) {
            $components[$key] = (int) ($analytics[$key] ?? 0);
        }

        return $components;
    }

    /**
     * Get how one post's score was calculated: `native` for the platform's own
     * total, `summed` when the declared parts stood in.
     *
     * @param  array<string, int|float|string>|null  $analytics
     */
    public function scoredSource(?array $analytics): string
    {
        return $this->scoringKeys($analytics) === [$this->interactions->nativeKey] ? 'native' : 'summed';
    }

    /**
     * Get the keys one post is scored from.
     *
     * The platform's own total wins when present. Its absence is not zero
     * engagement, so the declared parts stand in.
     *
     * @param  array<string, int|float|string>|null  $analytics
     * @return list<string>
     */
    private function scoringKeys(?array $analytics): array
    {
        $nativeKey = $this->interactions->nativeKey;

        if ($analytics === null || $nativeKey === null || array_key_exists($nativeKey, $analytics)) {
            return $this->interactions->components;
        }

        return $this->interactions->fallbackKeys !== []
            ? $this->interactions->fallbackKeys
            : $this->interactions->components;
    }

    /**
     * @param  array<string, int|float|string>|null  $analytics
     */
    public function value(string $key, ?array $analytics): int
    {
        return (int) ($analytics[$key] ?? 0);
    }
}
