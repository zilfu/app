<?php

namespace App\Services;

use App\Models\Organization;
use App\Models\User;

class TeamMemberQuota
{
    public function __construct(private AccountQuota $accountQuota) {}

    /**
     * Get the largest team size, including the owner, or null when unlimited.
     */
    public function memberLimit(User $owner): ?int
    {
        if ($owner->hasGiftedPlan()) {
            return null;
        }

        return $this->accountQuota->currentPlan($owner)->teamMemberLimit();
    }

    public function hasPaidAccess(User $owner): bool
    {
        return $this->memberLimit($owner) === null;
    }

    /**
     * Judged by the organization's owner, not by the person who sends or
     * accepts the invitation.
     */
    public function canInviteMembers(Organization $organization): bool
    {
        return $organization->user !== null && $this->hasPaidAccess($organization->user);
    }

    /**
     * Lock the owner until the invitation is saved.
     */
    public function canInviteMembersForUpdate(Organization $organization): bool
    {
        return $this->ownerHasPaidAccessForUpdate($organization);
    }

    /**
     * Check the limit while holding the lock that activation and suspension
     * use.
     *
     * The caller must already be inside the transaction that creates the
     * membership.
     */
    public function canAcceptInvitationForUpdate(Organization $organization): bool
    {
        return $this->ownerHasPaidAccessForUpdate($organization);
    }

    private function ownerHasPaidAccessForUpdate(Organization $organization): bool
    {
        $owner = User::query()
            ->whereKey($organization->user_id)
            ->lockForUpdate()
            ->first();

        return $owner !== null && $this->hasPaidAccess($owner);
    }
}
