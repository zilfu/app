<?php

namespace App\Http\Resources\Analytics;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * One account's full analytics report, as the page receives it.
 *
 * The docblocks below become the API documentation and the SDK's types.
 *
 * @property array<string, mixed> $resource
 */
class AccountReportResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            /** The payload contract version, e.g. `analytics.v2`. The URL is never versioned. */
            'contract' => (string) $this->resource['contract'],
            /** The account the report describes. */
            'account' => $this->account(),
            /** The reporting window, its timezone and the preceding comparison window. */
            'range' => $this->range(),
            /** What the numbers are counted on, and whether the comparison cohort has had time to mature. */
            'basis' => $this->basis(),
            /** Whether collection is ok, partial, paused, disconnected, unsupported or has never run. */
            'collection' => $this->collectionStatus(),
            /** How many posts and days the range actually rests on. */
            'coverage' => $this->coverage(),
            /** Every metric this platform declares, with its definition, unit and current health. */
            'metrics' => $this->metrics(),
            /** The key of the metric this platform leads with, if any. */
            'headline_metric' => $this->resource['headline_metric'] === null ? null : (string) $this->resource['headline_metric'],
            /** Summed post metrics for the range, each against the previous window. */
            'totals' => $this->totals(),
            /** The account's interaction score, whether the platform reports one natively, and what this range's score was built from. */
            'interactions' => $this->interactions(),
            /** Declared rates, each naming what it divided by. */
            'rates' => $this->rates(),
            /** The daily publish-date cohort series. */
            'series' => $this->series(),
            /** Account-level history — followers and every other declared account metric. */
            'audience' => $this->audience(),
        ];
    }

    /**
     * The account the report describes.
     *
     * @return array{id: int, social: string, display_name: string, handler: string|null, avatar: string|null, disconnected_at: string|null}
     */
    private function account(): array
    {
        return $this->resource['account'];
    }

    /**
     * The reporting window, its timezone and the preceding comparison window.
     *
     * @return array{from: string, to: string, timezone: string, days: int, previous_from: string, previous_to: string}
     */
    private function range(): array
    {
        return $this->resource['range'];
    }

    /**
     * @return array{series: string, values: string, note: string, comparison_immature: bool}|null
     */
    private function basis(): ?array
    {
        return $this->resource['basis'];
    }

    /**
     * @return array{state: string, reason: string|null, remedy: string|null, last_collected_at: string|null, cadence_hours: int, polling_window_days: int}
     */
    private function collectionStatus(): array
    {
        return $this->resource['collection'];
    }

    /**
     * @return array{posts_in_range: int, posts_imported: int, days_in_range: int, days_with_posts: int}|null
     */
    private function coverage(): ?array
    {
        return $this->resource['coverage'];
    }

    /**
     * @return list<array{key: string, label: string, definition: string, unit: string, accumulation: string, scope: string, role: string, window_days: int|null, headline: bool, chartable: bool, status: string, reason: string|null, remedy: string|null}>
     */
    private function metrics(): array
    {
        return $this->resource['metrics'];
    }

    /**
     * Rolling-window metrics have no comparison, so their `previous` and
     * `change_pct` are null.
     *
     * @return list<array{key: string, label: string, unit: string, value: int|null, previous: int|null, change_pct: float|null, change_unit: string, status: string, reason: string|null, remedy: string|null}>
     */
    private function totals(): array
    {
        return $this->resource['totals'];
    }

    /**
     * Get the interaction score.
     *
     * `native` says whether the platform publishes a total at all. `source` and
     * `components` describe this range, and with a `mixed` source the
     * components don't add up to the total.
     *
     * @return array{key: string, label: string, definition: string, native: bool, source: string, components: list<string>, value: int|null, previous: int|null, change_pct: float|null, change_unit: string, status: string, reason: string|null, remedy: string|null}|null
     */
    private function interactions(): ?array
    {
        return $this->resource['interactions'];
    }

    /**
     * @return list<array{key: string, label: string, definition: string, numerator_key: string, denominator_key: string, denominator_label: string|null, denominator_unit: string|null, basis: string, value: float|null, per_post_mean: float|null, previous: float|null, change_pp: float|null, change_unit: string, status: string, reason: string|null, remedy: string|null}>
     */
    private function rates(): array
    {
        return $this->resource['rates'];
    }

    /**
     * Get the current results of each day's posts, by publish date.
     *
     * `values` says how they accumulate. A day without posts is null.
     *
     * @return array{basis: string, values: string, note: string, interval: string, timezone: string, metrics: list<string>, points: list<array{date: string, posts: int, values: array<string, int|null>|null}>}|null
     */
    private function series(): ?array
    {
        return $this->resource['series'];
    }

    /**
     * @return array{supported: bool, metrics: list<string>, points: list<array{date: string, values: array<string, int>}>, labels?: array<string, string>, latest?: array{date: string, values: array<string, int>}|null, change?: array<string, int>}
     */
    private function audience(): array
    {
        return $this->resource['audience'];
    }
}
