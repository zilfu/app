<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Resources\AccountResource;
use App\Http\Resources\Analytics\AccountPostsResource;
use App\Models\Account;
use App\Models\SharedReport;
use App\Services\Analytics\AnalyticsRange;
use App\Services\Analytics\Reporting\AccountReport;
use App\Services\Analytics\Reporting\PostList;
use App\Services\Analytics\Reporting\SelectsReportAccount;
use App\Services\Analytics\Reporting\SharedReportList;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The analytics page, one account at a time.
 */
class AnalyticsPageController extends Controller
{
    use SelectsReportAccount;

    public function __invoke(
        Request $request,
        AccountReport $report,
        PostList $posts,
        SharedReportList $reports,
    ): Response|RedirectResponse {
        $space = $request->attributes->get('space');
        Gate::authorize('view', $space);

        if ($legacy = $this->legacyRedirect($request)) {
            return $legacy;
        }

        $accounts = $this->reportableAccounts($space);
        $account = $this->selectAccount($accounts, $request->query('account_id'));

        $timezone = $space->timezone ?? 'UTC';
        [$from, $to] = AnalyticsRange::parse($request->query('from'), $request->query('to'), $timezone);

        $canShare = Gate::allows('create', [SharedReport::class, $space]);

        return Inertia::render('analytics', [
            'accounts' => AccountResource::collection($accounts),
            'account_id' => $account?->id,
            'from' => $from->toDateString(),
            'to' => $to->toDateString(),
            'timezone' => $timezone,
            'space_name' => $space->name,
            'can_share' => $canShare,
            /**
             * Deferred, because the panel is closed when the page opens.
             */
            'shared_reports' => $canShare
                ? Inertia::defer(fn (): array => $reports->forSpace($space))
                : null,
            'report' => $account === null
                ? null
                : Inertia::defer(fn (): array => $report->cached($account, $from, $to, $timezone)),
            /**
             * The table's sort and page are in the URL and inside this payload,
             * so they get no props of their own.
             */
            'posts' => $account === null
                ? null
                : Inertia::defer(fn (): array => (new AccountPostsResource($posts->for(
                    $account,
                    $from,
                    $to,
                    $timezone,
                    $this->sortKey($request, $posts, $account),
                    (string) $request->string('dir', 'desc'),
                    $request->integer('per_page', PostList::DEFAULT_PER_PAGE),
                    $request->integer('page', 1),
                )))->resolve()),
        ]);
    }

    /**
     * An old link can carry a sort key this account doesn't have, so fall back
     * to the default instead of failing.
     */
    private function sortKey(Request $request, PostList $posts, Account $account): string
    {
        $sort = (string) $request->string('sort', PostList::DEFAULT_SORT);

        return in_array($sort, $posts->sortableKeys($account), true) ? $sort : PostList::DEFAULT_SORT;
    }

    /**
     * Old links with several accounts open the first one.
     */
    private function legacyRedirect(Request $request): ?RedirectResponse
    {
        $legacy = collect((array) $request->query('account_ids', []))->filter()->values();

        if ($legacy->isEmpty()) {
            return null;
        }

        return redirect()->route('analytics', [
            ...$request->except('account_ids'),
            'account_id' => (int) $legacy->first(),
        ]);
    }
}
