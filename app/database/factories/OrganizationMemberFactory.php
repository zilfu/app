<?php

namespace Database\Factories;

use App\Enums\OrganizationRole;
use App\Enums\SpacePermission;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\OrganizationMember>
 */
class OrganizationMemberFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'organization_id' => Organization::factory(),
            'user_id' => User::factory(),
            'permissions' => OrganizationRole::default()->permissions(),
            'joined_at' => now(),
        ];
    }

    /**
     * A member with a specific set of permissions.
     *
     * @param  array<int, SpacePermission>  $permissions
     */
    public function permissions(array $permissions): static
    {
        return $this->state(fn () => ['permissions' => $permissions]);
    }
}
