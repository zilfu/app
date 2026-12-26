<?php

use App\Enums\PostKind;

return [

    /*
    |--------------------------------------------------------------------------
    | Import Window
    |--------------------------------------------------------------------------
    |
    | How many days back the daily import fetches posts. Importing a post again
    | also refreshes its media URLs, which expire.
    |
    */

    'window_days' => (int) env('IMPORT_WINDOW_DAYS', 15),

    /*
    |--------------------------------------------------------------------------
    | Retention
    |--------------------------------------------------------------------------
    |
    | The number of days after which imported posts are deleted, or null to keep
    | them.
    |
    */

    'retention_days' => env('IMPORT_RETENTION_DAYS') !== null
        ? (int) env('IMPORT_RETENTION_DAYS')
        : null,

    /*
    |--------------------------------------------------------------------------
    | Per-driver Skip Policy
    |--------------------------------------------------------------------------
    |
    | The kinds of posts each platform doesn't import, as values of
    | App\Enums\PostKind.
    |
    */

    'threads' => [
        'skip' => [
            PostKind::Reply->value,
            PostKind::Repost->value,
        ],
    ],

    'instagram' => [
        'skip' => [],
    ],

    'facebook' => [
        'skip' => [
            PostKind::Repost->value,
        ],
    ],

];
