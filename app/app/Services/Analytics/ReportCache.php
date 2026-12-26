<?php

namespace App\Services\Analytics;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

/**
 * The generation token that every cached analytics report is keyed by.
 *
 * One token invalidates the page, the REST endpoint and the MCP tools together.
 * It is random rather than a timestamp, so two invalidations in the same second
 * both count.
 */
class ReportCache
{
    public const KEY = 'analytics:generation';

    public const TTL_HOURS = 6;

    public static function generation(): string
    {
        return (string) Cache::get(self::KEY, 'v0');
    }

    public static function bust(): void
    {
        Cache::forever(self::KEY, (string) Str::uuid());
    }
}
