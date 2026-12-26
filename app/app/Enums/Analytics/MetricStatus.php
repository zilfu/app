<?php

namespace App\Enums\Analytics;

/**
 * Whether a metric's number can be trusted.
 *
 * Anything other than Ok or Paused is served as null, never as zero.
 */
enum MetricStatus: string
{
    case Ok = 'ok';

    /** Declared by the platform but not collected for this account right now. */
    case Unavailable = 'unavailable';

    /** Collection is switched off for the whole social; stored values are frozen. */
    case Paused = 'paused';

    /**
     * Determine if the stored number may be shown.
     *
     * Paused values were really collected, so they still are.
     */
    public function servesValue(): bool
    {
        return $this !== self::Unavailable;
    }
}
