<?php

namespace App\Enums\Analytics;

/**
 * Why an account's analytics look the way they do.
 *
 * "No posts in this range" is not one of these, because it says nothing about
 * collection.
 */
enum CollectionState: string
{
    /** Collecting normally. */
    case Ok = 'ok';

    /** At least one declared metric is currently uncollectable for this account. */
    case Partial = 'partial';

    /** No analytics driver exists for this social. */
    case Unsupported = 'unsupported';

    /** Collection is switched off for the whole social; stored values are frozen. */
    case Paused = 'paused';

    /** The account needs reconnecting before anything can be collected. */
    case Disconnected = 'disconnected';

    /** Supported and connected, but nothing has come back yet. */
    case NeverCollected = 'never_collected';

    /**
     * Get the next step this state suggests, if any.
     *
     * Partial has none, because it depends on which metrics are missing: see
     * CollectionStatus.
     */
    public function remedy(): ?string
    {
        return match ($this) {
            self::Disconnected => 'reconnect',
            self::NeverCollected => 'wait',
            self::Ok, self::Partial, self::Paused, self::Unsupported => null,
        };
    }
}
