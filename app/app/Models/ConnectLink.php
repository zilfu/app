<?php

namespace App\Models;

use App\Enums\SpacePermission;
use App\Services\AccountQuota;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\MassPrunable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * A public link that lets an agency's client connect their own accounts to a
 * space, without a Zilfu login.
 *
 * It can also repair an expired connection. Each space has at most one active
 * link. The token is found by its hash, and an encrypted copy lets the agency
 * copy the link again.
 */
class ConnectLink extends Model
{
    use MassPrunable;

    public const TOKEN_LENGTH = 48;

    public const EXPIRES_IN_HOURS = 48;

    protected $fillable = [
        'space_id',
        'created_by',
        'token_hash',
        'token',
        'expires_at',
        'revoked_at',
    ];

    /**
     * @return array<string, string>
     */
    protected $hidden = [
        'token',
        'token_hash',
    ];

    protected function casts(): array
    {
        return [
            'token' => 'encrypted',
            'expires_at' => 'datetime',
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
     *
     * @return array{0: self, 1: string} the link and its raw token
     */
    public static function mint(Space $space, User $creator): array
    {
        $raw = Str::random(self::TOKEN_LENGTH);

        /**
         * Locked, because two requests would otherwise leave two active links.
         */
        $link = DB::transaction(function () use ($space, $creator, $raw): self {
            Space::query()->whereKey($space->id)->lockForUpdate()->first();

            static::query()
                ->where('space_id', $space->id)
                ->live()
                ->update(['revoked_at' => now()]);

            return static::create([
                'space_id' => $space->id,
                'created_by' => $creator->id,
                'token_hash' => self::hashToken($raw),
                'token' => $raw,
                'expires_at' => now()->addHours(self::EXPIRES_IN_HOURS),
            ]);
        });

        return [$link, $raw];
    }

    public static function hashToken(string $raw): string
    {
        return hash('sha256', $raw);
    }

    public static function findByRawToken(string $raw): ?self
    {
        return static::query()->where('token_hash', self::hashToken($raw))->first();
    }

    /**
     * @param  Builder<ConnectLink>  $query
     */
    public function scopeLive(Builder $query): void
    {
        $query->whereNull('revoked_at')->where('expires_at', '>', now());
    }

    public function isLive(): bool
    {
        return $this->revoked_at === null && $this->expires_at->isFuture();
    }

    /**
     * Determine if the link still works: it is active, the plan covers it, and
     * its creator can still manage the accounts.
     */
    public function isUsable(): bool
    {
        if (! $this->isLive() || ! $this->space || ! $this->creator) {
            return false;
        }

        return app(AccountQuota::class)->allowsConnectLinks($this->space->user)
            && $this->space->hasPermission($this->creator, SpacePermission::ManageAccounts);
    }

    /**
     * The OAuth callback also sends the client back here, without a session.
     */
    public function url(): string
    {
        return route('connect.show', $this->token);
    }

    public function revoke(): void
    {
        $this->update(['revoked_at' => now()]);
    }

    /**
     * @return Builder<ConnectLink>
     */
    public function prunable(): Builder
    {
        return static::query()->where('expires_at', '<', now()->subDays(30));
    }
}
