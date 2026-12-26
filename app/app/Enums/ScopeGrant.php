<?php

namespace App\Enums;

/**
 * What we know about one OAuth scope on one account.
 *
 * Unknown covers platforms that don't report their grants and older accounts.
 * It must not be treated as Denied, or working accounts would be asked to
 * reconnect.
 */
enum ScopeGrant: string
{
    case Granted = 'granted';
    case Denied = 'denied';
    case Unknown = 'unknown';

    /**
     * Determine if this state blocks a feature. Only a confirmed denial does.
     */
    public function blocksUse(): bool
    {
        return $this === self::Denied;
    }
}
