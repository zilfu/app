<?php

namespace App\Services\OAuth;

use App\Enums\AccountCapability;
use App\Enums\ScopeGrant;
use App\Models\Account;

/**
 * What we know about the OAuth scopes behind an account's token.
 *
 * Some platforms report their grants when connecting. Others, such as Threads,
 * only reveal a missing scope by refusing a call.
 *
 * Anything else is Unknown, which must let the user try: it covers every older
 * account.
 */
class AccountScopes
{
    public function state(Account $account, string $scope): ScopeGrant
    {
        $stored = $account->scope_state ?? [];

        if (in_array($scope, $this->list($stored, 'denied'), true)) {
            return ScopeGrant::Denied;
        }

        $granted = $stored['granted'] ?? null;

        if (! is_array($granted)) {
            return ScopeGrant::Unknown;
        }

        return in_array($scope, $this->list($stored, 'granted'), true)
            ? ScopeGrant::Granted
            : ScopeGrant::Denied;
    }

    /**
     * Determine if a capability is known to be unusable. An Unknown scope is
     * not.
     */
    public function lacks(Account $account, AccountCapability $capability): bool
    {
        foreach ($this->scopesFor($account->social, $capability) as $scope) {
            if ($this->state($account, $scope)->blocksUse()) {
                return true;
            }
        }

        return false;
    }

    /**
     * Get the lost capabilities worth naming in a reconnect prompt.
     *
     * @return list<AccountCapability>
     */
    public function unavailableCapabilities(Account $account): array
    {
        return array_values(array_filter(
            AccountCapability::cases(),
            fn (AccountCapability $capability): bool => $capability->isNameable()
                && $this->lacks($account, $capability),
        ));
    }

    /**
     * Store the scopes a platform reported.
     *
     * Null means the check could not run, and must leave the account Unknown
     * rather than mark every scope as denied.
     *
     * @param  list<string>|null  $granted
     * @param  list<string>  $denied  Scopes withheld for this specific account —
     *                                Facebook's per-page granular grants, where
     *                                the user shared a Page but held a
     *                                permission back on it.
     */
    public function recordGranted(Account $account, ?array $granted, array $denied = []): void
    {
        if ($granted === null && $denied === []) {
            return;
        }

        $state = array_filter([
            'granted' => $granted === null ? null : array_values(array_unique($granted)),
            'denied' => array_values(array_unique($denied)),
            'checked_at' => now()->toIso8601String(),
        ], fn ($value): bool => $value !== null);

        $account->forceFill(['scope_state' => $state])->save();
    }

    /**
     * Record that a call was refused for want of this scope.
     *
     * This leaves `granted` alone, because a scope can be revoked after it was
     * granted.
     */
    public function recordDenied(Account $account, string $scope): void
    {
        $stored = $account->scope_state ?? [];
        $denied = $this->list($stored, 'denied');

        if (in_array($scope, $denied, true)) {
            return;
        }

        $denied[] = $scope;

        $account->forceFill([
            'scope_state' => array_merge($stored, [
                'denied' => $denied,
                'checked_at' => now()->toIso8601String(),
            ]),
        ])->save();
    }

    /**
     * Record a denied capability, when the driver doesn't know the platform's
     * scope for it.
     */
    public function recordCapabilityDenied(Account $account, AccountCapability $capability): void
    {
        foreach ($this->scopesFor($account->social, $capability) as $scope) {
            $this->recordDenied($account, $scope);
        }
    }

    /**
     * Forget everything, because a reconnected account has a new token.
     */
    public function reset(Account $account): void
    {
        if ($account->scope_state === null) {
            return;
        }

        $account->forceFill(['scope_state' => null])->save();
    }

    /**
     * @return list<string>
     */
    public function scopesFor(string $social, AccountCapability $capability): array
    {
        $scopes = config("oauth.capability_scopes.{$social}.{$capability->value}", []);

        return is_array($scopes) ? array_values(array_filter($scopes, is_string(...))) : [];
    }

    /**
     * @param  array<string, mixed>  $stored
     * @return list<string>
     */
    private function list(array $stored, string $key): array
    {
        $values = $stored[$key] ?? [];

        return is_array($values) ? array_values(array_filter($values, is_string(...))) : [];
    }
}
