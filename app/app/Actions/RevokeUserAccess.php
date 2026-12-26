<?php

namespace App\Actions;

use App\Models\User;
use App\Services\ConnectedAssistants;
use Illuminate\Support\Facades\DB;

/**
 * Cut off every credential an account holds: password, remember-me cookie,
 * sessions, API tokens and MCP OAuth grants.
 *
 * Used when someone proves ownership of an email that an unverified account
 * already claimed. Whoever made that account picked its password without ever
 * proving the address was theirs, so nothing they hold can carry over.
 */
class RevokeUserAccess
{
    public function __construct(private EndUserSessions $endSessions, private ConnectedAssistants $assistants) {}

    public function handle(User $user): void
    {
        DB::transaction(function () use ($user): void {
            $user->forceFill(['password' => null])->save();

            $user->tokens()->delete();

            $this->assistants->disconnect($user);
        });

        $this->endSessions->handle($user);

        // The account keeps having a key; just not the one the old holder saw.
        $user->ensurePrimaryApiToken();
    }
}
