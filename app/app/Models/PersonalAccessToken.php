<?php

namespace App\Models;

use Laravel\Sanctum\PersonalAccessToken as SanctumPersonalAccessToken;

/**
 * Sanctum's token, with an encrypted copy for the one that is the account's API
 * key.
 *
 * Requests are still checked against the hash in `token`. `secret` only lets
 * the settings show the key again.
 */
class PersonalAccessToken extends SanctumPersonalAccessToken
{
    /**
     * How many of the last characters a masked key shows.
     */
    private const VISIBLE_TAIL = 5;

    protected $fillable = [
        'name',
        'token',
        'abilities',
        'expires_at',
        'is_primary',
        'secret',
    ];

    protected $hidden = [
        'token',
        'secret',
    ];

    /**
     * Laravel merges these with the parent's `$casts`.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_primary' => 'boolean',
            'secret' => 'encrypted',
        ];
    }

    /**
     * Get the key as it is shown before it is revealed: its start, its last
     * characters, and dots.
     */
    public function maskedSecret(): ?string
    {
        if (! $this->secret) {
            return null;
        }

        $prefix = (string) config('sanctum.token_prefix', '');
        [$id, $rest] = array_pad(explode('|', $this->secret, 2), 2, '');

        /**
         * Read the prefix from the key itself, because the config may have
         * changed since.
         */
        $head = $id.'|'.(str_starts_with($rest, $prefix) ? $prefix : '');
        $tail = substr($this->secret, -self::VISIBLE_TAIL);

        return $head.str_repeat('•', 24).$tail;
    }
}
