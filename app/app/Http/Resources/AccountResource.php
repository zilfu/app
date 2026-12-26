<?php

namespace App\Http\Resources;

use App\Enums\AccountCapability;
use App\Services\OAuth\AccountScopes;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AccountResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'social' => $this->social,
            'display_name' => $this->display_name,
            'handler' => $this->handler,
            'profile_url' => $this->profile_url,
            'avatar' => $this->avatar,
            'is_active' => $this->is_active,
            /** When the account was parked because the plan no longer covers it. Null when the account is active, and null when the user deactivated it themselves. */
            'quota_parked_at' => $this->quota_parked_at?->toIso8601String(),
            'disconnected_at' => $this->disconnected_at?->toIso8601String(),
            /** Features unavailable on this connection until it is reconnected. */
            'unavailable_capabilities' => $this->unavailableCapabilities($request),
        ];
    }

    /**
     * Get the names of the unavailable features, never the platform's scopes.
     *
     * Empty also covers accounts whose scopes are unknown.
     *
     * @return list<string>
     */
    private function unavailableCapabilities(Request $request): array
    {
        return array_map(
            fn (AccountCapability $capability): string => $capability->value,
            app(AccountScopes::class)->unavailableCapabilities($this->resource),
        );
    }
}
