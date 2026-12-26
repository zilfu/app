<?php

namespace App\Models;

use App\Enums\OrganizationRole;
use App\Enums\SpacePermission;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\AsEnumCollection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\Pivot;
use Illuminate\Database\Query\Builder as QueryBuilder;

/**
 * A membership of an organization. It covers every space, or only the chosen
 * ones.
 */
class OrganizationMember extends Pivot
{
    /** @use HasFactory<\Database\Factories\OrganizationMemberFactory> */
    use HasFactory;

    protected $table = 'organization_members';

    public $incrementing = true;

    protected $fillable = [
        'organization_id',
        'user_id',
        'permissions',
        'all_spaces',
        'joined_at',
        'free_plan_grandfathered_at',
        'quota_suspended_at',
    ];

    /** @var array<string, mixed> */
    protected $attributes = [
        'all_spaces' => true,
    ];

    /**
     * @return array<string, mixed>
     */
    protected function casts(): array
    {
        return [
            'all_spaces' => 'boolean',
            'permissions' => AsEnumCollection::of(SpacePermission::class),
            'joined_at' => 'datetime',
            'free_plan_grandfathered_at' => 'datetime',
            'quota_suspended_at' => 'datetime',
        ];
    }

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * The chosen spaces. Only used when `all_spaces` is off.
     */
    public function spaces(): BelongsToMany
    {
        return $this->belongsToMany(Space::class, 'organization_member_spaces', 'organization_member_id', 'space_id');
    }

    /**
     * Give access to these spaces only, or to every space when null.
     *
     * @param  array<int, int>|null  $spaceIds
     */
    public function limitToSpaces(?array $spaceIds): void
    {
        $this->newQuery()->whereKey($this->getKey())->update(['all_spaces' => $spaceIds === null]);
        $this->all_spaces = $spaceIds === null;

        $this->spaces()->sync($spaceIds ?? []);
        $this->unsetRelation('spaces');
    }

    /**
     * Get the ids of the chosen spaces, or null for every space.
     *
     * @return array<int, int>|null
     */
    public function spaceIds(): ?array
    {
        return $this->all_spaces ? null : $this->spaces->modelKeys();
    }

    public function reaches(Space $space): bool
    {
        return $this->all_spaces || $this->spaces->contains($space);
    }

    /**
     * Limit a query that joins or reads the memberships to those that cover a
     * space.
     *
     * @param  int|string  $space  the space's id, or the column that holds it
     */
    public static function whereReaches(Builder $query, int|string $space): void
    {
        $query->where('organization_members.all_spaces', true)
            ->orWhereExists(fn (QueryBuilder $query) => $query
                ->from('organization_member_spaces')
                ->whereColumn('organization_member_spaces.organization_member_id', 'organization_members.id')
                ->when(
                    is_int($space),
                    fn (QueryBuilder $query) => $query->where('organization_member_spaces.space_id', $space),
                    fn (QueryBuilder $query) => $query->whereColumn('organization_member_spaces.space_id', $space),
                ));
    }

    /**
     * Get what this member may do.
     *
     * Managing the team is left out for limited members, because they could
     * give themselves and others access to every space.
     *
     * @return array<int, SpacePermission>
     */
    public function effectivePermissions(): array
    {
        $permissions = $this->permissions?->all() ?? [];

        return $this->all_spaces
            ? $permissions
            : array_values(array_filter(
                $permissions,
                fn (SpacePermission $permission) => $permission !== SpacePermission::ManageTeam,
            ));
    }

    public function role(): ?OrganizationRole
    {
        return OrganizationRole::fromPermissions($this->permissions ?? []);
    }
}
