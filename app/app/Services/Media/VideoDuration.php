<?php

namespace App\Services\Media;

class VideoDuration
{
    /**
     * Write a duration as "90s" or "15 min 1s".
     *
     * Rounded up, so a video just over a limit never reads as equal to it.
     */
    public static function format(float $seconds): string
    {
        $total = (int) ceil($seconds);

        if ($total < 120) {
            return "{$total}s";
        }

        $minutes = intdiv($total, 60);
        $rest = $total % 60;

        return $rest === 0 ? "{$minutes} min" : "{$minutes} min {$rest}s";
    }
}
