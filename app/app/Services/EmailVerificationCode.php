<?php

namespace App\Services;

use App\Mail\Account\VerifyEmailAddress;
use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;

/**
 * The six digits mailed next to the confirmation link, for someone who reads
 * their email on another device than the one they signed up on.
 *
 * Only a hash is kept, for as long as the link lasts, and a new email replaces
 * the code of the one before.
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
     * Count a try, and say whether it may go ahead. Six digits can be guessed,
     * so asking for a new code does not reset the count, and neither does
     * deleting the account and signing up with the same address again.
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

    /** Tied to the address as the link is, so a code never confirms a different one. */
    private function key(User $user): string
    {
        return "email-verification-code:{$user->getKey()}:".sha1($user->getEmailForVerification());
    }
}
