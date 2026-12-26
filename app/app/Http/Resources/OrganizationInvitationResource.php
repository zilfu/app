<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property \App\Models\OrganizationInvitation $resource
 */
class OrganizationInvitationResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'email' => $this->email,
            'role' => $this->role()?->value,
            'permissions' => $this->permissions?->pluck('value')->all() ?? [],
            // The spaces this invitation gives access to, or null for every space.
            'space_ids' => $this->space_ids,
            'expires_at' => $this->expires_at,
            'accepted_at' => $this->accepted_at,
            'created_at' => $this->created_at,
            'is_expired' => $this->isExpired(),
        ];
    }
}
