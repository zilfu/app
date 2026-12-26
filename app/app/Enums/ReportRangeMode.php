<?php

namespace App\Enums;

enum ReportRangeMode: string
{
    /** A standing window ending today, recomputed on every view. */
    case Rolling = 'rolling';

    /** Two dates that never move. */
    case Fixed = 'fixed';

    public function label(): string
    {
        return match ($this) {
            self::Rolling => 'Rolling window',
            self::Fixed => 'Fixed dates',
        };
    }
}
