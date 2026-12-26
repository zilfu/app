<?php

namespace App\Http\Controllers\Reports;

use App\Http\Controllers\Controller;
use App\Models\SharedReport;
use App\Services\Analytics\Reporting\SharedReportBuilder;
use Illuminate\Http\Response;

/**
 * A shared report, which needs no account.
 *
 * Its link is the only credential, so an unknown token only ever answers with a
 * 404.
 */
class PublicReportController extends Controller
{
    public function __invoke(string $token, SharedReportBuilder $builder): Response
    {
        $report = SharedReport::query()
            ->where('token', $token)
            ->with('space.organization')
            ->first();

        abort_if($report === null, 404);

        $report->recordView();

        return response()
            ->view('reports.show', $builder->build($report))
            ->header('X-Robots-Tag', 'noindex, nofollow');
    }
}
