<?php

namespace App\Models;

use App\Services\AccountQuota;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * A public link through which a client approves a space's posts, without a
 * Zilfu login.
 *
 * It works until someone turns it off, because a client comes back to it for
 * every new post. Each space has at most one active link. The token is found by
 * its hash, and an encrypted copy lets the team copy the link again.
 */
class ApprovalLink extends Model
{
    public const TOKEN_LENGTH = 48;

    protected $fillable = [
        'space_id',
        'created_by',
        'token_hash',
        'token',
        'revoked_at',
    ];

    protected $hidden = [
        'token',
        'token_hash',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'token' => 'encrypted',
            'revoked_at' => 'datetime',
        ];
    }

    public function space(): BelongsTo
    {
        return $this->belongsTo(Space::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * Create a link and revoke the one it replaces.
     */
    public static function mint(Space $space, User $creator): self
    {
        $raw = Str::random(self::TOKEN_LENGTH);

        /**
         * Locked, because two requests would otherwise leave two active links.
         */
        return DB::transaction(function () use ($space, $creator, $raw): self {
            Space::query()->whereKey($space->id)->lockForUpdate()->first();

            self::revokeFor($space);

            return static::create([
                'space_id' => $space->id,
                'created_by' => $creator->id,
                'token_hash' => self::hashToken($raw),
                'token' => $raw,
            ]);
        });
    }

    public static function revokeFor(Space $space): void
    {
        static::query()->where('space_id', $space->id)->live()->update(['revoked_at' => now()]);
    }

    /**
     * Get the space's link, if it has one that works.
     */
    public static function activeFor(Space $space): ?self
    {
        $link = static::query()->where('space_id', $space->id)->live()->latest('id')->first();

        return $link?->isUsable() ? $link : null;
    }

    public static function hashToken(string $raw): string
    {
        return hash('sha256', $raw);
    }

    /**
     * Find a link that works.
     */
    public static function findUsable(string $raw): ?self
    {
        $link = static::query()->where('token_hash', self::hashToken($raw))->first();

        return $link?->isUsable() ? $link : null;
    }

    /**
     * @param  Builder<ApprovalLink>  $query
     */
    public function scopeLive(Builder $query): void
    {
        $query->whereNull('revoked_at');
    }

    /**
     * Determine if the link still works: nobody turned it off, the plan covers
     * it, and its creator still manages the space.
     */
    public function isUsable(): bool
    {
        if ($this->revoked_at !== null || ! $this->space || ! $this->creator) {
            return false;
        }

        return app(AccountQuota::class)->allowsConnectLinks($this->space->user)
            && $this->space->canManageSettingsBy($this->creator);
    }

    public function url(): string
    {
        return route('approve.show', $this->token);
    }
}
