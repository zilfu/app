<?php

namespace App\Services\Analytics\Reporting;

use App\Enums\Analytics\CollectionState;
use App\Enums\Analytics\MetricStatus;
use App\Enums\PostStatus;
use App\Models\Account;
use App\Models\Post;
use App\Services\Analytics\AnalyticsManager;
use App\Services\Analytics\AnalyticsRange;
use Carbon\Carbon;

/**
 * The dashboard's few figures for one account over the last 30 days, each with
 * the days behind it.
 *
 * Cut from the account report rather than computed beside it, so the dashboard
 * and the analytics page cannot disagree about a number, or about whether there
 * is one. What a network does not report is left out here instead of shown as a
 * dash: the analytics page is where a missing number gets explained.
 */
class DashboardResults
{
    public const DAYS = 30;

    /** There is at least one figure to show. */
    public const STATE_READY = 'ready';

    /** Nothing has ever been published from this account. */
    public const STATE_NEVER_PUBLISHED = 'never_published';

    /** Something was published once, but not in this range. */
    public const STATE_QUIET = 'quiet';

    /** Posts went out, and their numbers have not come back yet. */
    public const STATE_COLLECTING = 'collecting';

    /** The network gives this account no numbers at all. */
    public const STATE_UNAVAILABLE = 'unavailable';

    /** What a network calls the people who follow an account. */
    private const FOLLOWER_KEYS = ['followers', 'subscribers'];

    public function __construct(
        private readonly AccountReport $report,
        private readonly AnalyticsManager $manager,
    ) {}

    /**
     * @return array{state: string, figures: list<array{key: string, label: string, value: int|float, kind: 'daily'|'level', points: list<array{date: string, value: int|float|null}>}>}
     */
    public function for(Account $account, string $timezone): array
    {
        $today = Carbon::today($timezone);

        [$from, $to] = AnalyticsRange::parse(
            $today->copy()->subDays(self::DAYS - 1)->toDateString(),
            $today->toDateString(),
            $timezone,
        );

        $report = $this->report->cached($account, $from, $to, $timezone);

        $followers = $this->followers($report);
        $hasPosts = ($report['coverage']['posts_in_range'] ?? 0) > 0;

        /**
         * Without a post in range the other two are zero for lack of anything
         * to add up. Beside a follower count that is a fact worth showing; on
         * their own they would be a chart of nothing.
         */
        $figures = $hasPosts || $followers !== null
            ? array_values(array_filter([
                $this->reach($report),
                $this->interactions($account, $report, $from, $to, $timezone),
                $followers,
            ]))
            : [];

        return [
            'state' => $figures === [] ? $this->emptyState($account, $report, $from, $to) : self::STATE_READY,
            'figures' => $figures,
        ];
    }

    /**
     * How far the posts got, under the network's own name for it: views,
     * impressions, reach.
     *
     * @param  array<string, mixed>  $report
     * @return array<string, mixed>|null
     */
    private function reach(array $report): ?array
    {
        $key = $report['headline_metric'];
        $total = collect($report['totals'])->firstWhere('key', $key);

        if ($key === null || $total === null || $total['value'] === null) {
            return null;
        }

        $points = array_map(fn (array $point): array => [
            'date' => $point['date'],
            // A day with nothing published earned nothing. A post whose number is missing is a gap.
            'value' => $point['values'] === null ? 0 : ($point['values'][$key] ?? null),
        ], $report['series']['points'] ?? []);

        return $this->figure($key, $total['label'], $total['value'], 'daily', $points);
    }

    /**
     * Every interaction by the day its post went out. The report charts likes,
     * comments and the rest apart, and adding those lines up would double-count
     * on a network that also sends a total of its own, so the days are scored
     * the way the report's own total is.
     *
     * @param  array<string, mixed>  $report
     * @return array<string, mixed>|null
     */
    private function interactions(Account $account, array $report, Carbon $from, Carbon $to, string $timezone): ?array
    {
        $interactions = $report['interactions'];
        $set = $this->manager->metricSet($account);

        if ($set === null
            || $interactions === null
            || $interactions['value'] === null
            || ! MetricStatus::from($interactions['status'])->servesValue()) {
            return null;
        }

        $byDay = Post::query()
            ->where('account_id', $account->id)
            ->analyticsEligible()
            ->publishedBetween($from, $to)
            ->get(['id', 'published_at', 'analytics'])
            ->groupBy(fn (Post $post): string => $post->published_at->copy()->setTimezone($timezone)->toDateString())
            ->map(fn ($posts): int => $posts->sum(fn (Post $post): int => $set->interactionsFor($post->analytics)));

        $points = array_map(fn (array $point): array => [
            'date' => $point['date'],
            'value' => $byDay->get($point['date'], 0),
        ], $report['series']['points'] ?? []);

        return $this->figure($interactions['key'], $interactions['label'], $interactions['value'], 'daily', $points);
    }

    /**
     * @param  array<string, mixed>  $report
     * @return array<string, mixed>|null
     */
    private function followers(array $report): ?array
    {
        $audience = $report['audience'];
        $key = collect(self::FOLLOWER_KEYS)->first(fn (string $key): bool => in_array($key, $audience['metrics'], true));
        $value = $key === null ? null : ($audience['latest']['values'][$key] ?? null);

        if ($value === null) {
            return null;
        }

        $byDay = collect($audience['points'])->keyBy('date');

        // Every day of the range, so this line spans the same dates as the other two.
        $points = array_map(fn (array $point): array => [
            'date' => $point['date'],
            'value' => $byDay->get($point['date'])['values'][$key] ?? null,
        ], $report['series']['points'] ?? []);

        return $this->figure($key, $audience['labels'][$key] ?? $key, $value, 'level', $points);
    }

    /**
     * @param  'daily'|'level'  $kind
     * @param  list<array{date: string, value: int|float|null}>  $points
     * @return array<string, mixed>
     */
    private function figure(string $key, string $label, int|float $value, string $kind, array $points): array
    {
        return compact('key', 'label', 'value', 'kind', 'points');
    }

    /** @param  array<string, mixed>  $report */
    private function emptyState(Account $account, array $report, Carbon $from, Carbon $to): string
    {
        if (in_array($report['collection']['state'], [CollectionState::Unsupported->value, CollectionState::Paused->value], true)) {
            return self::STATE_UNAVAILABLE;
        }

        $published = $account->posts()->whereNull('parent_id')->where('status', PostStatus::Published);

        return match (true) {
            (clone $published)->publishedBetween($from, $to)->exists() => self::STATE_COLLECTING,
            $published->exists() => self::STATE_QUIET,
            default => self::STATE_NEVER_PUBLISHED,
        };
    }
}
