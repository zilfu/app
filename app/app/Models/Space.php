<?php

namespace App\Models;

use App\Enums\OrganizationRole;
use App\Enums\SpacePermission;
use App\Support\Branding;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class Space extends Model
{
    /** @use HasFactory<\Database\Factories\SpaceFactory> */
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'name',
        'organization_id',
    ];

    /**
     * The timezone belongs to the organization.
     */
    protected function timezone(): Attribute
    {
        return Attribute::make(
            get: fn (): string => $this->organization?->timezone ?? 'UTC',
        );
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function accounts(): HasMany
    {
        return $this->hasMany(Account::class);
    }

    public function slots(): HasMany
    {
        return $this->hasMany(Slot::class);
    }

    public function media(): HasMany
    {
        return $this->hasMany(Media::class);
    }

    public function webhooks(): HasMany
    {
        return $this->hasMany(Webhook::class);
    }

    public function bioPage(): HasOne
    {
        return $this->hasOne(BioPage::class);
    }

    public function sharedReports(): HasMany
    {
        return $this->hasMany(SharedReport::class);
    }

    /**
     * Get the brand of this space's reports.
     */
    public function effectiveBranding(): Branding
    {
        return Branding::for($this);
    }

    /**
     * The organization's team.
     *
     * Some of them may be limited to other spaces, so use reachableMembers() to
     * decide who sees this one. Attaching someone here adds them to the
     * organization, not to this space alone.
     */
    public function members(): BelongsToMany
    {
        return $this->belongsToMany(
            User::class,
            'organization_members',
            'organization_id',
            'user_id',
            'organization_id',
            'id'
        )
            ->using(OrganizationMember::class)
            ->withPivot('id', 'permissions', 'all_spaces', 'joined_at', 'free_plan_grandfathered_at', 'quota_suspended_at')
            ->wherePivotNull('quota_suspended_at')
            ->withTimestamps();
    }

    /**
     * Get the members who can reach this space. Its owner isn't one of them.
     *
     * @return Collection<int, User>
     */
    public function reachableMembers(): Collection
    {
        return $this->members()
            ->where(fn (Builder $query) => OrganizationMember::whereReaches($query, $this->getKey()))
            ->get();
    }

    public function isOwnedBy(User $user): bool
    {
        return $this->user_id === $user->id;
    }

    /**
     * Determine if the user is a member.
     *
     * Always asks the organization, because a loaded `members` relation doesn't
     * include its owner.
     */
    public function isMemberedBy(User $user): bool
    {
        return (bool) $this->organization?->membershipOf($user)?->reaches($this);
    }

    public function isAccessibleBy(User $user): bool
    {
        return ($this->isOwnedBy($user) && ! $this->organization?->hasSuspendedMembership($user))
            || (bool) $this->organization?->isOwnedBy($user)
            || $this->isMemberedBy($user);
    }

    /**
     * Limit the query to the spaces this user can reach.
     *
     * Keep this in step with isAccessibleBy(), or lists and policies would
     * disagree.
     */
    public function scopeAccessibleBy(Builder $query, User $user): void
    {
        $query->where(function (Builder $query) use ($user) {
            $query->where('spaces.user_id', $user->id)
                ->orWhereHas('organization', fn (Builder $query) => $query->where('organizations.user_id', $user->id))
                ->orWhereHas('members', fn (Builder $query) => $query
                    ->where('users.id', $user->id)
                    ->where(fn (Builder $query) => OrganizationMember::whereReaches($query, 'spaces.id')));
        })->where(function (Builder $query) use ($user) {
            /**
             * An organization's owner can never be suspended.
             */
            $query->whereHas('organization', fn (Builder $query) => $query->where('organizations.user_id', $user->id))
                ->orWhereDoesntHave('organization.allMembers', fn (Builder $query) => $query
                    ->where('users.id', $user->id)
                    ->whereNotNull('organization_members.quota_suspended_at'));
        });
    }

    /**
     * Get the user's permissions in this space. Its owner and the
     * organization's owner have all of them.
     *
     * @return array<int, SpacePermission>
     */
    public function permissionsFor(User $user): array
    {
        if ($this->isOwnedBy($user)) {
            return $this->organization?->hasSuspendedMembership($user)
                ? []
                : SpacePermission::all();
        }

        return $this->organization?->isOwnedBy($user) || $this->isMemberedBy($user)
            ? $this->organization->permissionsFor($user)
            : [];
    }

    public function hasPermission(User $user, SpacePermission $permission): bool
    {
        return in_array($permission, $this->permissionsFor($user), true);
    }

    /**
     * Get the user's role in this space, or null when their permissions match
     * none.
     */
    public function roleFor(User $user): ?OrganizationRole
    {
        if ($this->isOwnedBy($user)) {
            return $this->organization?->hasSuspendedMembership($user)
                ? null
                : OrganizationRole::Owner;
        }

        return $this->organization?->isOwnedBy($user) || $this->isMemberedBy($user)
            ? $this->organization->roleFor($user)
            : null;
    }

    /**
     * Determine if the user may change the space's settings, as an owner or
     * manager.
     */
    public function canManageSettingsBy(User $user): bool
    {
        return in_array($this->roleFor($user), [OrganizationRole::Owner, OrganizationRole::Manager], true);
    }

    /**
     * Determine if the user may change what this author wrote. Everyone may
     * change their own work, and an owner or manager everyone's.
     *
     * Callers also check the permission for the action itself.
     */
    public function canChangeWorkOf(int $authorId, User $user): bool
    {
        return $authorId === $user->id || $this->canManageSettingsBy($user);
    }

    /**
     * Determine if the user holds at least one post permission.
     */
    public function canManageContentBy(User $user): bool
    {
        $permissions = $this->permissionsFor($user);

        foreach (SpacePermission::postPermissions() as $postPermission) {
            if (in_array($postPermission, $permissions, true)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Determine if the user is a member without any permission.
     */
    public function isReadOnlyBy(User $user): bool
    {
        return ! $this->isOwnedBy($user)
            && $this->isMemberedBy($user)
            && $this->permissionsFor($user) === [];
    }
}
