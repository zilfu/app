<?php

namespace App\Jobs;

use App\Models\Account;
use App\Services\OAuth\Drivers\GoogleBusinessDriver;

class RevokeGoogleBusinessAccess extends RevokeGoogleAccess
{
    public function __construct(public string $login, string $token)
    {
        $this->token = $token;
    }

    /**
     * One login covers every profile that a person connected, in any workspace.
     *
     * Sessions are encrypted, so the database can't search them.
     */
    protected function stillNeeded(): bool
    {
        return Account::query()
            ->where('social', 'google_business')
            ->whereNull('disconnected_at')
            ->select(['id', 'session'])
            ->lazyById()
            ->contains(fn (Account $account): bool => GoogleBusinessDriver::login($account) === $this->login);
    }
}
