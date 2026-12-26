<?php

namespace App\Models;

use App\Enums\OrganizationRole;
use App\Enums\SpacePermission;
use DateTimeZone;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\URL;

class Organization extends Model
{
    /** @use HasFactory<\Database\Factories\OrganizationFactory> */
    use HasFactory;

    /**
     * The name of an organization until its owner chooses one.
     */
    public const DEFAULT_NAME = 'Acme';

    protected $fillable = [
        'name',
        'timezone',
        'branding',
    ];

    protected $attributes = [
        'timezone' => 'UTC',
        'weekly_digest_enabled' => true,
    ];

    /** @var array<int, bool> */
    private array $membershipCache = [];

    /** @var array<int, array<int, SpacePermission>> */
    private array $permissionsCache = [];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'branding' => 'array',
            'weekly_digest_enabled' => 'boolean',
            'weekly_digest_sent_for' => 'date',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function spaces(): HasMany
    {
        return $this->hasMany(Space::class);
    }

    /**
     * The team. Each member reaches every space the organization holds.
     */
    public function members(): BelongsToMany
    {
        return $this->allMembers()->wherePivotNull('quota_suspended_at');
    }

    /**
     * The team, including suspended members.
     */
    public function allMembers(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'organization_members')
            ->using(OrganizationMember::class)
            ->withPivot('permissions', 'joined_at', 'free_plan_grandfathered_at', 'quota_suspended_at')
            ->withTimestamps();
    }

    public function invitations(): HasMany
    {
        return $this->hasMany(OrganizationInvitation::class);
    }

    /**
     * Get the link that turns the weekly digest off.
     *
     * It never expires, because someone may open an old email.
     */
    public function weeklyDigestUnsubscribeUrl(): string
    {
        return URL::signedRoute('digest.unsubscribe', ['organization' => $this->id]);
    }

    /**
     * Take over the timezone detected by the browser, unless one was already
     * chosen. UTC counts as not chosen.
     *
     * An unknown timezone is ignored, because this must not interrupt a trial
     * or checkout.
     */
    public function adoptDetectedTimezone(?string $timezone): void
    {
        if (! $timezone || ! in_array($timezone, DateTimeZone::listIdentifiers(), true)) {
            return;
        }

        if ($this->timezone && $this->timezone !== 'UTC') {
            return;
        }

        $this->timezone = $timezone;
        $this->save();
    }

    public function isOwnedBy(User $user): bool
    {
        return $this->user_id === $user->id;
    }

    /**
     * Determine if the user's membership is suspended because of the plan.
     */
    public function hasSuspendedMembership(User $user): bool
    {
        return ! $this->isOwnedBy($user)
            && $this->allMembers()
                ->where('users.id', $user->id)
                ->wherePivotNotNull('quota_suspended_at')
                ->exists();
    }

    public function isMemberedBy(User $user): bool
    {
        if ($this->relationLoaded('members')) {
            return $this->members->contains('id', $user->id);
        }

        return $this->membershipCache[$user->id] ??= $this->members()->where('users.id', $user->id)->exists();
    }

    public function isAccessibleBy(User $user): bool
    {
        return $this->isOwnedBy($user) || $this->isMemberedBy($user);
    }

    /**
     * Get the user's permissions in this organization. The owner has all of
     * them, and a stranger none.
     *
     * @return array<int, SpacePermission>
     */
    public function permissionsFor(User $user): array
    {
        if ($this->isOwnedBy($user)) {
            return SpacePermission::all();
        }

        if ($this->relationLoaded('members')) {
            $permissions = $this->members->firstWhere('id', $user->id)?->pivot->permissions;

            return $permissions !== null ? $permissions->all() : [];
        }

        if (! array_key_exists($user->id, $this->permissionsCache)) {
            $raw = $this->members()->where('users.id', $user->id)->value('organization_members.permissions');
            $values = $raw !== null ? (json_decode($raw, true) ?: []) : [];
            $this->permissionsCache[$user->id] = array_values(array_filter(array_map(
                fn ($value) => SpacePermission::tryFrom($value),
                $values
            )));
        }

        return $this->permissionsCache[$user->id];
    }

    public function hasPermission(User $user, SpacePermission $permission): bool
    {
        return $this->isOwnedBy($user)
            || in_array($permission, $this->permissionsFor($user), true);
    }

    /**
     * Get the user's role, or null when their permissions match none.
     */
    public function roleFor(User $user): ?OrganizationRole
    {
        if ($this->isOwnedBy($user)) {
            return OrganizationRole::Owner;
        }

        return OrganizationRole::fromPermissions($this->permissionsFor($user));
    }
}
