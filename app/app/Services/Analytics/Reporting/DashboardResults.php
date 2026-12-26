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
 * The dashboard's figures for one account over the last 30 days.
 *
 * Taken from the account report, so the dashboard and the analytics page always
 * agree. What a network doesn't report is left out.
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
         * Without a post in range, the other figures are only worth showing
         * beside a follower count.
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
     * Get how far the posts got, under the network's own name for it.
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
            // A day without posts counts as zero. A post whose number is
            // missing leaves a gap.
            'value' => $point['values'] === null ? 0 : ($point['values'][$key] ?? null),
        ], $report['series']['points'] ?? []);

        return $this->figure($key, $total['label'], $total['value'], 'daily', $points);
    }

    /**
     * Get every interaction by the day its post went out.
     *
     * Scored the way the report's total is, because adding up its separate
     * charts could count a network's own total twice.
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

        // Cover every day of the range, like the other two lines.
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
