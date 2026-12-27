<?php

namespace App\Jobs;

use App\Models\Account;

class RevokeYouTubeAccess extends RevokeGoogleAccess
{
    public function __construct(public string $sid, string $token)
    {
        $this->token = $token;
    }

    /**
     * The channel may have been connected again.
     */
    protected function stillNeeded(): bool
    {
        return Account::query()
            ->where('social', 'youtube')
            ->where('sid', $this->sid)
            ->whereNull('disconnected_at')
            ->exists();
    }
}
