<?php

namespace App\Services;

use App\Models\OrganizationMember;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

class TeamMembershipManager
{
    public function __construct(private TeamMemberQuota $quota) {}

    /**
     * Restore every suspended membership, and end the exemption for teams from
     * before the limit.
     */
    public function activate(User $owner): int
    {
        return DB::transaction(function () use ($owner): int {
            $owner = $this->lockOwner($owner);

            if (! $this->quota->hasPaidAccess($owner)) {
                return 0;
            }

            return $this->activateMemberships($owner);
        });
    }

    /**
     * Suspend access inside organizations whose paid plan ended.
     */
    public function suspend(User $owner): int
    {
        return DB::transaction(function () use ($owner): int {
            $owner = $this->lockOwner($owner);

            if ($this->quota->hasPaidAccess($owner)) {
                return 0;
            }

            return $this->suspendMemberships($owner);
        });
    }

    /**
     * Repair the memberships when a subscription webhook was late or missed.
     */
    public function reconcile(User $owner): int
    {
        return DB::transaction(function () use ($owner): int {
            $owner = $this->lockOwner($owner);

            return $this->quota->hasPaidAccess($owner)
                ? $this->activateMemberships($owner)
                : $this->suspendMemberships($owner);
        });
    }

    public function reconcileAll(): int
    {
        $updated = 0;

        User::query()
            ->whereHas('organizations.allMembers')
            ->select('id')
            ->chunkById(100, function ($owners) use (&$updated): void {
                foreach ($owners as $owner) {
                    $updated += $this->reconcile($owner);
                }
            });

        return $updated;
    }

    private function lockOwner(User $owner): User
    {
        return User::query()->lockForUpdate()->findOrFail($owner->id);
    }

    private function membershipsFor(User $owner): Builder
    {
        return OrganizationMember::query()
            ->whereIn('organization_id', $owner->organizations()->select('id'));
    }

    private function activateMemberships(User $owner): int
    {
        return $this->membershipsFor($owner)
            ->where(function (Builder $memberships): void {
                $memberships
                    ->whereNotNull('free_plan_grandfathered_at')
                    ->orWhereNotNull('quota_suspended_at');
            })
            ->update([
                'free_plan_grandfathered_at' => null,
                'quota_suspended_at' => null,
                'updated_at' => now(),
            ]);
    }

    private function suspendMemberships(User $owner): int
    {
        return $this->membershipsFor($owner)
            ->whereNull('quota_suspended_at')
            ->whereNull('free_plan_grandfathered_at')
            ->update([
                'quota_suspended_at' => now(),
                'updated_at' => now(),
            ]);
    }
}
