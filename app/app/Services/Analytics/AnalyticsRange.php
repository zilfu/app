<?php

namespace App\Services\Analytics;

use Carbon\Carbon;

class AnalyticsRange
{
    /**
     * Resolve a from/to pair into a reporting window in the organization
     * timezone.
     *
     * Defaults to the last 7 days, never ends after today, and spans 365 days
     * at most. Inverted and wholly future ranges fall back to the default.
     *
     * The returned dates are local instants: filter posts with
     * Post::publishedBetween(), and compare DATE columns with their local date
     * strings.
     *
     * @return array{0: Carbon, 1: Carbon}
     */
    public static function parse(mixed $fromInput, mixed $toInput, string $timezone = 'UTC'): array
    {
        $today = Carbon::today($timezone);
        $defaultFrom = $today->copy()->subDays(6);
        $defaultTo = $today->copy();

        $parse = function (mixed $value) use ($timezone): ?Carbon {
            if (! is_string($value) || trim($value) === '') {
                return null;
            }

            return rescue(fn () => Carbon::parse($value, $timezone)->setTimezone($timezone), null, false);
        };

        $from = ($parse($fromInput) ?? $defaultFrom)->startOfDay();
        $to = $parse($toInput) ?? $defaultTo;

        if ($to->gt($today)) {
            $to = $today->copy();
        }

        if ($to->lt($from)) {
            [$from, $to] = [$defaultFrom, $defaultTo];
        }

        if ($from->diffInDays($to) > 365) {
            $from = $to->copy()->subDays(365);
        }

        return [$from->startOfDay(), $to->endOfDay()];
    }
}
