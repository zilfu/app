<?php

namespace App\Services\Analytics;

use App\Services\Concerns\DetectsMetaTokenRevocation;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Log;

trait ReportsAnalyticsFailures
{
    use DetectsMetaTokenRevocation;

    /**
     * Report a failure without failing the fetch.
     *
     * Rate limits are expected, and platform outages are only logged, because
     * both are retried on the next run.
     */
    protected function reportFailure(\Throwable $e): void
    {
        if ($e instanceof RequestException) {
            $status = $e->response->status();

            if ($status === 429) {
                return;
            }

            if ($status >= 500) {
                Log::warning('Analytics provider request failed server-side', [
                    'driver' => static::class,
                    'status' => $status,
                    'body' => mb_substr($e->response->body(), 0, 500),
                ]);

                return;
            }
        }

        report($e);
    }
}
