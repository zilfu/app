<?php

namespace App\Services;

use App\Models\User;
use Closure;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/**
 * Who may create an account without an invitation.
 *
 * On a self-hosted server, the first account becomes the administrator and
 * closes sign-up.
 */
class Registration
{
    public const CLOSED_MESSAGE = 'Sign-up is closed on this server. Ask its administrator for an invitation.';

    public function isOpen(): bool
    {
        return ! config('app.self_hosted') || User::query()->doesntExist();
    }

    /**
     * Create an account, or return null when sign-up is closed.
     *
     * The lock ensures that only one person can be the first.
     *
     * @param  Closure(): User  $create
     */
    public function register(Closure $create): ?User
    {
        if (! config('app.self_hosted')) {
            return DB::transaction($create);
        }

        return Cache::lock('first-registration', 30)->block(10, fn (): ?User => DB::transaction(function () use ($create): ?User {
            if (! $this->isOpen()) {
                return null;
            }

            return tap($create(), fn (User $user) => $user->forceFill(['is_admin' => true])->save());
        }));
    }
}
