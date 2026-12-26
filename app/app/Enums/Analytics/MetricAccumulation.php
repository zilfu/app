<?php

namespace App\Enums\Analytics;

/**
 * How a metric's stored value behaves over time, and so how two values may be
 * compared.
 */
enum MetricAccumulation: string
{
    /**
     * A lifetime counter. Today's value minus yesterday's is that day's
     * activity.
     */
    case Cumulative = 'cumulative';

    /** A rolling window, which can fall without anything being wrong. */
    case Windowed = 'windowed';

    /** A standing level, such as a follower count, which is never summed. */
    case Level = 'level';
}
