<?php

namespace App\Policies;

use App\Models\SharedReport;
use App\Models\Space;
use App\Models\User;

/**
 * Who may share a space's numbers outside it.
 *
 * Only the space's owner, because the report needs no login. `create` also
 * decides whether the share panel is shown.
 */
class SharedReportPolicy
{
    public function create(User $user, Space $space): bool
    {
        return $space->isAccessibleBy($user) && $space->isOwnedBy($user);
    }

    public function update(User $user, SharedReport $report): bool
    {
        return $report->space->isAccessibleBy($user) && $report->space->isOwnedBy($user);
    }

    public function delete(User $user, SharedReport $report): bool
    {
        return $report->space->isAccessibleBy($user) && $report->space->isOwnedBy($user);
    }
}
