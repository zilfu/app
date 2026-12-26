<?php

namespace App\Features\Concerns;

use App\Models\User;
use Laravel\Pennant\Feature;

/**
 * A flag that is given to people one at a time, with one switch that gives it
 * to everybody.
 *
 * The switch is the flag's value for no user in particular.
 */
trait OpensToEveryone
{
    /**
     * Pennant stores the first answer for each person, so this check runs
     * before the stored value to let the switch reach them.
     */
    public function before(?User $user): ?bool
    {
        // Reading the switch itself must not run this check again.
        if ($user === null) {
            return null;
        }

        return Feature::for(null)->active(static::class) ? true : null;
    }

    public function resolve(?User $user): bool
    {
        return false;
    }
}
