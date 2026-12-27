<?php

namespace App\Models;

use App\Enums\ResendEvent;
use App\Jobs\SendResendEvent;
use App\Mail\Alerts\AccountDisconnected as AccountDisconnectedMail;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;

class Account extends Model
{
    /** @use HasFactory<\Database\Factories\AccountFactory> */
    use HasFactory;

    protected static function booted(): void
    {
        static::updated(function (Account $account) {
            $account->notifyOwnerOnDisconnect();
        });

        static::created(function (Account $account) {
            $account->reportFirstConnection();
        });
    }

    /**
     * Report the owner's first connected account to Resend.
     *
     * This uses a query instead of the `space` relation, so the new model isn't
     * left with a stale copy.
     */
    private function reportFirstConnection(): void
    {
        $owner = $this->space()->first()?->user;

        if ($owner === null || $owner->accounts()->count() > 1) {
            return;
        }

        SendResendEvent::dispatch($owner, ResendEvent::AccountConnected);
    }

    /**
     * Email the owner when an account becomes disconnected, but not again while
     * it stays so.
     *
     * Disconnecting by hand deletes the row, so it sends nothing.
     */
    private function notifyOwnerOnDisconnect(): void
    {
        if ($this->disconnected_at === null || $this->getOriginal('disconnected_at') !== null) {
            return;
        }

        $owner = $this->space?->user;

        if ($owner !== null) {
            Mail::to($owner)->send(new AccountDisconnectedMail($this));
        }
    }

    protected $fillable = [
        'sid',
        'social',
        'display_name',
        'handler',
        'avatar',
        'session',
        'is_active',
        'disconnected_at',
        'client_connected_at',
        'analytics_metric_health',
        'analytics_fetched_at',
        'analytics_account_fetched_at',
        'scope_state',
    ];

    protected $hidden = [
        'session',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'session' => 'encrypted',
            'disconnected_at' => 'datetime',
            // Set by AccountParker, never when the owner switches an account
            // off. Not fillable, because only the system writes it.
            'quota_parked_at' => 'datetime',
            'client_connected_at' => 'datetime',
            'analytics_metric_health' => 'array',
            'analytics_fetched_at' => 'datetime',
            'analytics_account_fetched_at' => 'datetime',
            'scope_state' => 'array',
        ];
    }

    /** @return Attribute<string|null, never> */
    protected function avatar(): Attribute
    {
        return Attribute::make(
            get: fn (?string $value) => $value ? Storage::disk(config('filesystems.media'))->url($value) : null,
        );
    }

    /**
     * Get the account's public profile URL, or null when the platform provides
     * nothing to build it from.
     *
     * Facebook and LinkedIn only provide a display name, so their id is used
     * instead.
     *
     * @return Attribute<string|null, never>
     */
    protected function profileUrl(): Attribute
    {
        return Attribute::get(fn (): ?string => match ($this->social) {
            'facebook' => $this->sid ? "https://www.facebook.com/{$this->sid}" : null,
            'linkedin' => $this->linkedinCompanyUrl(),
            default => $this->handleProfileUrl(),
        });
    }

    /**
     * Organization pages can be reached by their id, but personal profiles
     * can't.
     */
    private function linkedinCompanyUrl(): ?string
    {
        $sid = (string) $this->sid;
        $prefix = 'urn:li:organization:';

        if (! str_starts_with($sid, $prefix)) {
            return null;
        }

        $id = substr($sid, strlen($prefix));

        return ctype_digit($id) ? "https://www.linkedin.com/company/{$id}/" : null;
    }

    /**
     * Build the URL from the username.
     *
     * TikTok may give a display name instead, so anything that can't be a
     * username is refused.
     */
    private function handleProfileUrl(): ?string
    {
        $handle = ltrim(trim((string) $this->handler), '@');

        if ($handle === '' || preg_match('/[^A-Za-z0-9._-]/', $handle) === 1) {
            return null;
        }

        return match ($this->social) {
            'threads' => "https://www.threads.net/@{$handle}",
            'instagram' => "https://www.instagram.com/{$handle}/",
            'tiktok' => "https://www.tiktok.com/@{$handle}",
            'pinterest' => "https://www.pinterest.com/{$handle}/",
            /**
             * A channel without a handle stores its id in both fields.
             */
            'youtube' => $handle === (string) $this->sid
                ? "https://www.youtube.com/channel/{$handle}"
                : "https://www.youtube.com/@{$handle}",
            'x' => "https://x.com/{$handle}",
            'bluesky' => "https://bsky.app/profile/{$handle}",
            default => null,
        };
    }

    /**
     * Determine if a social account is connected to another space. It can only
     * be in one at a time.
     */
    public static function isConnectedElsewhere(string $sid, string $social, int $exceptSpaceId): bool
    {
        return static::query()
            ->where('sid', $sid)
            ->where('social', $social)
            ->where('space_id', '!=', $exceptSpaceId)
            ->whereNull('disconnected_at')
            ->exists();
    }

    /**
     * Get the given social accounts that are already connected to another
     * space.
     *
     * @param  array<int, string>  $sids
     * @return array<int, string>
     */
    public static function sidsConnectedElsewhere(array $sids, string $social, int $exceptSpaceId): array
    {
        if ($sids === []) {
            return [];
        }

        return static::query()
            ->whereIn('sid', $sids)
            ->where('social', $social)
            ->where('space_id', '!=', $exceptSpaceId)
            ->whereNull('disconnected_at')
            ->pluck('sid')
            ->all();
    }

    public function space(): BelongsTo
    {
        return $this->belongsTo(Space::class);
    }

    public function posts(): HasMany
    {
        return $this->hasMany(Post::class);
    }

    public function inboxComments(): HasMany
    {
        return $this->hasMany(InboxComment::class);
    }

    /** @return MorphMany<MetricSnapshot, $this> */
    public function snapshots(): MorphMany
    {
        return $this->morphMany(MetricSnapshot::class, 'subject');
    }
}
