<?php

namespace App\Services\Analytics\Reporting;

use App\Models\SharedReport;
use App\Models\Space;

/**
 * A space's report links, shaped for the share panel on the analytics page.
 */
class SharedReportList
{
    /**
     * @return list<array<string, mixed>>
     */
    public function forSpace(Space $space): array
    {
        return $space->sharedReports()
            ->latest()
            ->get()
            ->map(fn (SharedReport $report): array => [
                'id' => $report->id,
                'title' => $report->title,
                'url' => $report->url(),
                'account_ids' => $report->account_ids,
                'range_mode' => $report->range_mode->value,
                'rolling_days' => $report->rolling_days,
                'starts_on' => $report->starts_on?->toDateString(),
                'ends_on' => $report->ends_on?->toDateString(),
                'view_count' => $report->view_count,
                'created_at' => $report->created_at?->toIso8601String(),
            ])
            ->all();
    }
}
