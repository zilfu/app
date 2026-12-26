<?php

namespace App\Services;

use App\Models\Account;
use App\Models\User;

/**
 * Switches off the connected accounts that a lapsed owner's plan no longer
 * covers, and back on when the plan returns.
 *
 * A parked account keeps its posts, analytics and connection. It still counts
 * toward the quota, or the owner could simply connect a replacement.
 */
class AccountParker
{
    public function __construct(private AccountQuota $quota) {}

    /**
     * Switch off every account beyond the plan's cap, keeping the oldest ones,
     * and return how many were parked.
     */
    public function park(User $owner): int
    {
        $max = $this->quota->maxConnectableAccounts($owner);

        if ($max === null) {
            return 0;
        }

        /**
         * Only active rows are candidates, so running this twice changes
         * nothing. Disconnected accounts still hold a slot, so they get no
         * special order.
         */
        $excess = $owner->accounts()
            ->where('accounts.is_active', true)
            ->orderBy('accounts.created_at')
            ->orderBy('accounts.id')
            ->pluck('accounts.id')
            ->slice($max)
            ->all();

        if ($excess === []) {
            return 0;
        }

        return Account::query()->whereIn('id', $excess)->update([
            'is_active' => false,
            'quota_parked_at' => now(),
        ]);
    }

    /**
     * Switch parked accounts back on while the plan has room, oldest first, and
     * return how many were restored.
     *
     * An account the owner switched off has no `quota_parked_at` and is left
     * alone.
     */
    public function unpark(User $owner): int
    {
        $parked = $owner->accounts()
            ->where('accounts.is_active', false)
            ->whereNotNull('accounts.quota_parked_at')
            ->orderBy('accounts.created_at')
            ->orderBy('accounts.id')
            ->pluck('accounts.id');

        if ($parked->isEmpty()) {
            return 0;
        }

        $max = $this->quota->maxConnectableAccounts($owner);

        /**
         * A null cap restores everything. Otherwise the room is what the active
         * accounts leave free.
         */
        if ($max !== null) {
            $active = $owner->accounts()->where('accounts.is_active', true)->count();

            $parked = $parked->take(max(0, $max - $active));
        }

        if ($parked->isEmpty()) {
            return 0;
        }

        return Account::query()->whereIn('id', $parked->all())->update([
            'is_active' => true,
            'quota_parked_at' => null,
        ]);
    }
}
