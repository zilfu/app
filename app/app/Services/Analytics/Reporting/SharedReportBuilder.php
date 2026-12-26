<?php

namespace App\Services\Analytics\Reporting;

use App\Models\Account;
use App\Models\SharedReport;
use App\Support\Branding;

/**
 * Assembles a shared report from AccountReport and PostList.
 *
 * It must never calculate a figure of its own, so the report always agrees with
 * the app. Accounts are never added together.
 */
class SharedReportBuilder
{
    use SelectsReportAccount;

    /**
     * The shared report has no pagination, so it shows as many rows as one page
     * allows.
     */
    private const POSTS_PER_PAGE = PostList::MAX_PER_PAGE;

    public function __construct(
        private readonly AccountReport $report,
        private readonly PostList $posts,
    ) {}

    /**
     * @return array{
     *     report: SharedReport,
     *     branding: Branding,
     *     space: string,
     *     timezone: string,
     *     from: string,
     *     to: string,
     *     sections: list<array{account: Account, report: array<string, mixed>, posts: array<string, mixed>}>,
     * }
     */
    public function build(SharedReport $report): array
    {
        $space = $report->space;
        $timezone = $space->timezone ?? 'UTC';
        [$from, $to] = $report->range();

        $accounts = $report->selectAccounts($this->reportableAccounts($space));

        $sections = $accounts
            ->map(fn (Account $account): array => [
                'account' => $account,
                'report' => $this->report->cached($account, $from, $to, $timezone),
                'posts' => $this->posts->for(
                    $account,
                    $from,
                    $to,
                    $timezone,
                    PostList::DEFAULT_SORT,
                    'desc',
                    self::POSTS_PER_PAGE,
                    1,
                ),
            ])
            ->values()
            ->all();

        return [
            'report' => $report,
            'branding' => $space->effectiveBranding(),
            'space' => $space->name,
            'timezone' => $timezone,
            'from' => $from->toDateString(),
            'to' => $to->toDateString(),
            'sections' => $sections,
        ];
    }
}
