<?php

namespace App\Models;

use App\Enums\OrganizationRole;
use App\Enums\SpacePermission;
use App\Models\Concerns\NormalizesEmail;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\AsEnumCollection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * An invitation into an organization, for every space or only the chosen ones.
 */
class OrganizationInvitation extends Model
{
    /** @use HasFactory<\Database\Factories\OrganizationInvitationFactory> */
    use HasFactory, NormalizesEmail;

    public const TOKEN_LENGTH = 48;

    public const EXPIRES_IN_DAYS = 7;

    protected $fillable = [
        'organization_id',
        'invited_by_user_id',
        'email',
        'permissions',
        'space_ids',
        'token',
        'expires_at',
        'accepted_at',
    ];

    /**
     * The token before it is hashed, only set for the email that carries it.
     * Never saved.
     */
    public ?string $raw_token = null;

    /**
     * @return array<string, mixed>
     */
    protected function casts(): array
    {
        return [
            'permissions' => AsEnumCollection::of(SpacePermission::class),
            'space_ids' => 'array',
            'expires_at' => 'datetime',
            'accepted_at' => 'datetime',
        ];
    }

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    /**
     * The spaces this invitation gives access to. Deleted ones are left out.
     */
    public function spaces(): HasMany
    {
        return $this->organization->spaces()
            ->when($this->space_ids !== null, fn (Builder $query) => $query->whereKey($this->space_ids));
    }

    public function inviter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'invited_by_user_id');
    }

    public function role(): ?OrganizationRole
    {
        return OrganizationRole::fromPermissions($this->permissions ?? []);
    }

    /**
     * @param  Builder<OrganizationInvitation>  $query
     */
    public function scopePending(Builder $query): void
    {
        $query->whereNull('accepted_at')->where('expires_at', '>', now());
    }

    /**
     * @param  Builder<OrganizationInvitation>  $query
     */
    public function scopeExpired(Builder $query): void
    {
        $query->whereNull('accepted_at')->where('expires_at', '<=', now());
    }

    public function isExpired(): bool
    {
        return $this->accepted_at === null && $this->expires_at->isPast();
    }

    public function isAccepted(): bool
    {
        return $this->accepted_at !== null;
    }

    public function isPending(): bool
    {
        return ! $this->isAccepted() && ! $this->isExpired();
    }

    public static function generateRawToken(): string
    {
        return Str::random(self::TOKEN_LENGTH);
    }

    public static function hashToken(string $raw): string
    {
        return hash('sha256', $raw);
    }

    public static function findByRawToken(string $raw): ?self
    {
        return static::query()->where('token', self::hashToken($raw))->first();
    }

    public static function defaultExpiry(): Carbon
    {
        return now()->addDays(self::EXPIRES_IN_DAYS);
    }
}
