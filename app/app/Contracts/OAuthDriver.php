<?php

namespace App\Contracts;

interface OAuthDriver
{
    public function getAuthUrl(string $state): string;

    /**
     * @param  array<string, mixed>  $stateData
     * @return array{access_token: string, expires_in: int, refresh_token?: string}
     */
    public function exchange(string $code, array $stateData = []): array;

    /**
     * @return array{access_token: string, expires_in: int, refresh_token?: string}
     */
    public function refresh(array $session): array;

    /**
     * `username` identifies the account and builds its profile URL.
     * `display_name` is optional and is what the app shows.
     *
     * @return array{id: string, username: string, display_name?: string, avatar_url: string|null}
     */
    public function getUserProfile(string $accessToken): array;
}
