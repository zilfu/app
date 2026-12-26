<?php

use App\Http\Middleware\LoadWholePage;

/** Merged over Passport's own config file, which holds every other setting. */
return [

    /*
     * Runs on every Passport route. Only the approval screen needs it: people
     * reach it from the sign-in page, which follows redirects by itself.
     */
    'middleware' => [LoadWholePage::class],

    /*
     * The folder of the signing keys, when they are files rather than
     * PASSPORT_PRIVATE_KEY and PASSPORT_PUBLIC_KEY. Self-hosted servers keep
     * them in a volume, so an update does not sign every assistant out.
     */
    'key_path' => env('PASSPORT_KEY_PATH'),

];
