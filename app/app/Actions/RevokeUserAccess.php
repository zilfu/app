<?php

namespace App\Actions;

use App\Models\User;
use App\Services\ConnectedAssistants;
use Illuminate\Support\Facades\DB;

/**
 * Revokes every credential of an account: password, sessions, API tokens and
 * OAuth grants.
 *
 * Used when someone proves they own an email that an unverified account had
 * already claimed.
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

        // The account still needs a key, but not the one its previous holder
        // saw.
        $user->ensurePrimaryApiToken();
    }
}
