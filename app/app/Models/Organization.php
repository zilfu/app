<?php

namespace App\Models;

use App\Enums\OrganizationRole;
use App\Enums\SpacePermission;
use DateTimeZone;
use Illuminate\Database\Eloquent\Collection;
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

    /** @var array<int, OrganizationMember|null> */
    private array $membershipCache = [];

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
     * The team. A member reaches every space, or only the chosen ones.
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
            ->withPivot('id', 'permissions', 'all_spaces', 'joined_at', 'free_plan_grandfathered_at', 'quota_suspended_at')
            ->withTimestamps();
    }

    /**
     * Get the whole team by name, with the spaces each member is limited to.
     *
     * @return Collection<int, User>
     */
    public function team(): Collection
    {
        $members = $this->allMembers()->orderBy('users.name')->get();

        Collection::make($members->pluck('pivot')->all())->load('spaces');

        return $members;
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

    /**
     * Get the user's active membership. The owner has none.
     */
    public function membershipOf(User $user): ?OrganizationMember
    {
        if ($this->relationLoaded('members')) {
            return $this->members->firstWhere('id', $user->id)?->pivot;
        }

        if (! array_key_exists($user->id, $this->membershipCache)) {
            $this->membershipCache[$user->id] = OrganizationMember::query()
                ->where('organization_id', $this->id)
                ->where('user_id', $user->id)
                ->whereNull('quota_suspended_at')
                ->first();
        }

        return $this->membershipCache[$user->id];
    }

    public function isMemberedBy(User $user): bool
    {
        return $this->membershipOf($user) !== null;
    }

    public function isAccessibleBy(User $user): bool
    {
        return $this->isOwnedBy($user) || $this->isMemberedBy($user);
    }

    /**
     * Get the user's permissions in this organization. The owner has all of
     * them, and a stranger none.
     *
     * They say nothing about which spaces the user can reach. Ask the space for
     * that.
     *
     * @return array<int, SpacePermission>
     */
    public function permissionsFor(User $user): array
    {
        if ($this->isOwnedBy($user)) {
            return SpacePermission::all();
        }

        return $this->membershipOf($user)?->effectivePermissions() ?? [];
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

        return $this->membershipOf($user)?->role();
    }
}
