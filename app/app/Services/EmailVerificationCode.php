<?php

namespace App\Services;

use App\Mail\Account\VerifyEmailAddress;
use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;

/**
 * The six-digit code sent with the confirmation link, for people who read their
 * email on another device.
 *
 * Only a hash is stored, and a new email replaces the previous code.
 */
class EmailVerificationCode
{
    private const TRIES_PER_WINDOW = 5;

    private const TRY_WINDOW_SECONDS = 3600;

    public function issue(User $user): string
    {
        $code = str_pad((string) random_int(0, 999_999), 6, '0', STR_PAD_LEFT);

        Cache::put($this->key($user), Hash::make($code), now()->addMinutes(VerifyEmailAddress::LINK_MINUTES));

        return $code;
    }

    /**
     * Count a try and determine if it may go ahead.
     *
     * A new code, or signing up again with the same address, doesn't reset the
     * count.
     */
    public function allowsTry(User $user): bool
    {
        $tries = RateLimiter::hit("email-verification-code-try:{$user->getEmailForVerification()}", self::TRY_WINDOW_SECONDS);

        return $tries <= self::TRIES_PER_WINDOW;
    }

    public function matches(User $user, #[\SensitiveParameter] string $code): bool
    {
        $hash = Cache::get($this->key($user));

        return is_string($hash) && Hash::check($code, $hash);
    }

    public function forget(User $user): void
    {
        Cache::forget($this->key($user));
    }

    /**
     * Tied to the address, so a code never confirms a different one.
     */
    private function key(User $user): string
    {
        return "email-verification-code:{$user->getKey()}:".sha1($user->getEmailForVerification());
    }
}
