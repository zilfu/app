<?php

use App\Http\Middleware\LoadWholePage;

/**
 * Merged with Passport's own config file.
 */
return [

    // Runs on every Passport route, though only the approval screen needs it.
    'middleware' => [LoadWholePage::class],

    // The folder of the signing keys, when they are files instead of
    // environment variables. Self-hosted servers keep them in a volume, so an
    // update doesn't sign every assistant out.
    'key_path' => env('PASSPORT_KEY_PATH'),

];
