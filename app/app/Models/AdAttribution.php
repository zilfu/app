<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\MassPrunable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * What lets Meta match a new customer's first payment to an ad, kept only for
 * sign-ups that allowed marketing cookies. The payment arrives on a Stripe
 * webhook, days after the browser that carried the consent and the cookies.
 *
 * The row is the permission to report: it goes once the payment is reported,
 * when the user withdraws consent, or when it is too old to be of use.
 */
class AdAttribution extends Model
{
    use MassPrunable;

    /** The longest Meta credits an ad after a click, in its 28-day click window. */
    public const KEPT_FOR_DAYS = 28;

    protected $fillable = [
        'user_id',
        'fbp',
        'fbc',
    ];

    protected $hidden = [
        'fbp',
        'fbc',
    ];

    protected function casts(): array
    {
        return [
            'fbp' => 'encrypted',
            'fbc' => 'encrypted',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function scopeUsable(Builder $query): void
    {
        $query->where('created_at', '>', now()->subDays(self::KEPT_FOR_DAYS));
    }

    public function prunable(): Builder
    {
        return static::query()->where('created_at', '<=', now()->subDays(self::KEPT_FOR_DAYS));
    }
}
