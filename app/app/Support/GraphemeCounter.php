<?php

namespace App\Support;

/**
 * Counts characters as people see them, so that an emoji counts as one however
 * it is built.
 */
final class GraphemeCounter
{
    public static function count(string $value): int
    {
        return (int) preg_match_all('/\X/u', $value);
    }
}
