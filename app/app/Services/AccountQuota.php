<?php

namespace App\Services;

use App\Enums\Plan;
use App\Models\Account;
use App\Models\Organization;
use App\Models\OrganizationMember;
use App\Models\User;

class AccountQuota
{
    /**
     * Count every connected account, including disconnected ones, which still
     * take a slot.
     */
    public function accountsUsed(User $user): int
    {
        return $user->accounts()->count();
    }

    public function currentPlan(User $user): Plan
    {
        if (! $user->onPaidPlan()) {
            return $user->hasLegacyFreePlan() ? Plan::Free : Plan::None;
        }

        return Plan::fromStripePrice($user->subscription('default')?->stripe_price);
    }

    /**
     * Determine if the user has a paid plan, a gift, or the legacy Free plan.
     */
    public function hasPlanAccess(User $user): bool
    {
        return $user->hasGiftedPlan() || $this->currentPlan($user) !== Plan::None;
    }

    /**
     * Determine if the user has plan access of their own, or through a
     * workspace they are an active member of.
     */
    public function mayUseApp(User $user): bool
    {
        return $this->hasPlanAccess($user) || $this->reachesOwnerWithPlanAccess($user);
    }

    public function reachesOwnerWithPlanAccess(User $user): bool
    {
        $organizationIds = OrganizationMember::query()
            ->where('user_id', $user->id)
            ->whereNull('quota_suspended_at')
            ->select('organization_id');

        return User::query()
            ->whereKeyNot($user->id)
            ->whereIn('id', Organization::query()->whereIn('id', $organizationIds)->select('user_id'))
            ->with('subscriptions')
            ->get()
            ->contains(fn (User $owner): bool => $this->hasPlanAccess($owner));
    }

    /**
     * Determine if the owner may use client connect links, which need a
     * subscription or a gift.
     */
    public function allowsConnectLinks(User $owner): bool
    {
        return $owner->hasGiftedPlan() || $owner->onPaidPlan();
    }

    public function maxConnectableAccounts(User $user): ?int
    {
        if ($user->hasGiftedPlan()) {
            return null;
        }

        return $this->currentPlan($user)->accountLimit();
    }

    /**
     * Get the free account slots, or null when the plan is unlimited.
     */
    public function remainingConnectableAccounts(User $user): ?int
    {
        $max = $this->maxConnectableAccounts($user);

        return $max === null ? null : max(0, $max - $this->accountsUsed($user));
    }

    public function canConnectAccount(User $user): bool
    {
        $max = $this->maxConnectableAccounts($user);

        return $max === null || $this->accountsUsed($user) < $max;
    }

    public function requiresUpgradeToConnect(User $user): bool
    {
        if ($user->hasGiftedPlan()) {
            return false;
        }

        $max = $this->maxConnectableAccounts($user);

        return $max !== null && $this->accountsUsed($user) >= $max;
    }
}
