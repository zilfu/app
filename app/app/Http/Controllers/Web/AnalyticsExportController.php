<?php

namespace App\Http\Controllers\Web;

use App\Enums\Analytics\MetricScope;
use App\Http\Controllers\Controller;
use App\Models\Account;
use App\Models\Post;
use App\Services\Analytics\AnalyticsManager;
use App\Services\Analytics\AnalyticsRange;
use App\Services\Analytics\Metrics\MetricDefinition;
use App\Services\Analytics\Metrics\MetricSet;
use App\Services\Analytics\Reporting\CollectionStatus;
use App\Services\Analytics\Reporting\SelectsReportAccount;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * The analytics CSV of one account.
 *
 * The columns are the metrics the account declares, so the file always has the
 * same shape. Metrics that can't be trusted are left empty, as on the page.
 */
class AnalyticsExportController extends Controller
{
    use SelectsReportAccount;

    public function __invoke(Request $request, AnalyticsManager $manager, CollectionStatus $collection): StreamedResponse
    {
        $space = $request->attributes->get('space');
        Gate::authorize('view', $space);

        $accounts = $this->reportableAccounts($space);
        $account = $this->selectAccountOrFail($accounts, $this->requestedAccountId($request));

        $timezone = $space->timezone ?? 'UTC';
        [$from, $to] = AnalyticsRange::parse($request->query('from'), $request->query('to'), $timezone);

        $set = $account === null ? null : $manager->metricSet($account);
        $metrics = $set?->postMetrics() ?? [];
        $health = $account === null ? [] : $this->health($collection, $account, $set, $metrics);

        $filename = $this->filename($account, $from, $to);

        return response()->streamDownload(function () use ($account, $metrics, $health, $from, $to, $timezone) {
            $out = fopen('php://output', 'w');

            fwrite($out, "\xEF\xBB\xBF");

            fputcsv($out, array_merge(
                ["published_at ({$timezone})", 'account', 'platform', 'content'],
                array_map(fn (MetricDefinition $metric): string => $this->header($metric, $health), $metrics),
            ), escape: '\\');

            if ($account !== null) {
                $this->writeRows($out, $account, $metrics, $health, $from, $to, $timezone);
            }

            fclose($out);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /**
     * Get each declared metric's health, once for the whole file.
     *
     * @param  list<MetricDefinition>  $metrics
     * @return array<string, array{serves: bool, reason: string|null}>
     */
    private function health(CollectionStatus $collection, Account $account, ?MetricSet $set, array $metrics): array
    {
        $state = $collection->for($account, $set)['state'];
        $health = [];

        foreach ($metrics as $metric) {
            $status = $collection->forMetric($account, $metric->key, $state, MetricScope::Post);

            $health[$metric->key] = [
                'serves' => $status['status']->servesValue(),
                'reason' => $status['reason'],
            ];
        }

        return $health;
    }

    /**
     * Get the column's heading, with the reason when its values are withheld,
     * because an empty cell can't explain itself.
     *
     * @param  array<string, array{serves: bool, reason: string|null}>  $health
     */
    private function header(MetricDefinition $metric, array $health): string
    {
        $entry = $health[$metric->key] ?? null;

        if ($entry === null || $entry['serves']) {
            return $metric->label;
        }

        return sprintf('%s (unavailable: %s)', $metric->label, $entry['reason'] ?? 'unknown');
    }

    /**
     * Name the account in the file name, or its id when the name has no usable
     * characters.
     */
    private function filename(?Account $account, Carbon $from, Carbon $to): string
    {
        $token = $account === null
            ? ''
            : (Str::slug($account->display_name) ?: 'account-'.$account->id).'-';

        return sprintf('analytics-%s%s-to-%s.csv', $token, $from->toDateString(), $to->toDateString());
    }

    /**
     * @param  resource  $out
     * @param  list<MetricDefinition>  $metrics
     * @param  array<string, array{serves: bool, reason: string|null}>  $health
     */
    private function writeRows(
        mixed $out,
        Account $account,
        array $metrics,
        array $health,
        Carbon $from,
        Carbon $to,
        string $timezone,
    ): void {
        $posts = Post::query()
            ->where('account_id', $account->id)
            ->analyticsEligible()
            ->publishedBetween($from, $to)
            ->latest('published_at')
            ->lazy();

        foreach ($posts as $post) {
            fputcsv($out, array_merge(
                [
                    $post->published_at->copy()->setTimezone($timezone)->toDateTimeString(),
                    $this->sanitizeCell($account->display_name),
                    $account->social,
                    $this->sanitizeCell(str($post->content ?? '')->squish()->limit(200)->toString()),
                ],
                array_map(
                    fn (MetricDefinition $metric): int|float|string => $this->cell($post->analytics, $metric, $health),
                    $metrics,
                ),
            ), escape: '\\');
        }
    }

    /**
     * Get one metric's cell for one post.
     *
     * Empty means unknown, so only a real zero is written as `0`.
     *
     * @param  array<string, int|float|string>|null  $analytics
     * @param  array<string, array{serves: bool, reason: string|null}>  $health
     */
    private function cell(?array $analytics, MetricDefinition $metric, array $health): int|float|string
    {
        if (! ($health[$metric->key]['serves'] ?? false)) {
            return '';
        }

        return $analytics[$metric->key] ?? '';
    }

    /**
     * Old links with several accounts export the first one, because a redirect
     * would break the download. An unknown id fails with a 404.
     */
    private function requestedAccountId(Request $request): mixed
    {
        $legacy = collect((array) $request->query('account_ids', []))->filter()->values();

        return $request->query('account_id') ?? $legacy->first();
    }

    /**
     * Escape the cells that spreadsheet apps would run as formulas.
     */
    private function sanitizeCell(string $value): string
    {
        return preg_match('/^[=+\-@\t\r]/', $value) === 1 ? "'".$value : $value;
    }
}
