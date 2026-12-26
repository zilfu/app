<?php

namespace App\Contracts;

/**
 * An OAuth driver whose tokens are too short-lived for the default refresh
 * margin.
 */
interface DeclaresRefreshWindow
{
    /**
     * Get how close to expiry a token is renewed, in seconds.
     *
     * This must exceed the longest job that runs on one token.
     */
    public function refreshWindowSeconds(): int;
}
