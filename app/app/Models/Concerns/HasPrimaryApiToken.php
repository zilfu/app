<?php

namespace App\Models\Concerns;

use App\Models\PersonalAccessToken;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * The account's API key: one token that can be shown again and rotated. Other
 * tokens are only shown once.
 */
trait HasPrimaryApiToken
{
    public const PRIMARY_TOKEN_NAME = 'Default';

    public function primaryApiToken(): ?PersonalAccessToken
    {
        return $this->tokens()->where('is_primary', true)->first();
    }

    /**
     * Get the key, creating it when there is none.
     */
    public function ensurePrimaryApiToken(): PersonalAccessToken
    {
        if ($existing = $this->primaryApiToken()) {
            return $existing;
        }

        /**
         * Locked, because two requests would otherwise create two keys.
         */
        return DB::transaction(function () {
            User::query()->whereKey($this->getKey())->lockForUpdate()->first();

            return $this->primaryApiToken() ?? $this->issuePrimaryApiToken();
        });
    }

    /**
     * Replace the key. The old one stops working immediately.
     */
    public function rotatePrimaryApiToken(): PersonalAccessToken
    {
        /**
         * Locked, because two requests would otherwise leave a second key that
         * is never shown.
         */
        return DB::transaction(function () {
            User::query()->whereKey($this->getKey())->lockForUpdate()->first();

            $this->tokens()->where('is_primary', true)->delete();

            return $this->issuePrimaryApiToken();
        });
    }

    /**
     * Create the token and keep an encrypted copy, because Sanctum only stores
     * a hash.
     */
    private function issuePrimaryApiToken(): PersonalAccessToken
    {
        $new = $this->createToken(self::PRIMARY_TOKEN_NAME);

        /** @var PersonalAccessToken $token */
        $token = $new->accessToken;

        $token->forceFill([
            'is_primary' => true,
            'secret' => $new->plainTextToken,
        ])->save();

        return $token;
    }
}
