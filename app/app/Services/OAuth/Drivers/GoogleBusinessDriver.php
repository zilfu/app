<?php

namespace App\Services\OAuth\Drivers;

use App\Exceptions\OAuthConnectRefusedException;
use App\Models\Account;
use Illuminate\Support\Facades\Http;

/**
 * Connects Google Business Profiles.
 *
 * Google calls a profile a "location", and keeps each one in an account: the
 * person's own, or a group they share with others.
 */
class GoogleBusinessDriver extends GoogleDriver
{
    private const ACCOUNTS_URL = 'https://mybusinessaccountmanagement.googleapis.com/v1/accounts';

    private const LOCATIONS_URL = 'https://mybusinessbusinessinformation.googleapis.com/v1';

    protected function social(): string
    {
        return 'google_business';
    }

    /**
     * Get which Google login an account was connected with.
     */
    public static function login(Account $account): ?string
    {
        return json_decode($account->session ?? '', true)['login'] ?? null;
    }

    /**
     * Get the tokens, and every profile this person manages.
     */
    public function exchange(string $code, array $stateData = []): array
    {
        $tokens = parent::exchange($code, $stateData);
        $token = $tokens['access_token'];

        $accounts = $this->all($token, self::ACCOUNTS_URL, 'accounts', ['pageSize' => 20]);

        /**
         * Google always lists the person's own account first, so it identifies
         * them.
         */
        $login = $accounts[0]['name'] ?? null;
        $locations = [];

        foreach ($accounts as $account) {
            $found = $this->all($token, self::LOCATIONS_URL."/{$account['name']}/locations", 'locations', [
                'pageSize' => 100,
                'readMask' => 'name,title,storefrontAddress',
            ]);

            foreach ($found as $location) {
                $locations[$location['name']] ??= [...$location, 'account' => $account['name']];
            }
        }

        if ($locations === []) {
            throw new OAuthConnectRefusedException('This Google account does not manage a Google Business Profile. Sign in with one that does, or create a profile on Google first.');
        }

        $titles = array_count_values(array_column($locations, 'title'));

        return [
            ...$tokens,
            'pages' => array_values(array_map(fn (array $location): array => [
                'id' => $location['name'],
                'name' => $this->displayName($location, $titles[$location['title'] ?? ''] ?? 0),
                'access_token' => $token,
                'refresh_token' => $tokens['refresh_token'],
                'expires_in' => $tokens['expires_in'],
                'granted_scopes' => $tokens['granted_scopes'],
                'session' => ['login' => $login, 'account' => $location['account']],
            ], $locations)),
        ];
    }

    public function getUserProfile(string $accessToken): array
    {
        $account = Http::withToken($accessToken)
            ->get(self::ACCOUNTS_URL, ['pageSize' => 1])
            ->throw()
            ->json('accounts.0');

        return [
            'id' => $account['name'],
            'username' => $account['accountName'] ?? $account['name'],
            'avatar_url' => null,
        ];
    }

    /**
     * Get every item of a list that Google splits into pages.
     *
     * @param  array<string, mixed>  $query
     * @return list<array<string, mixed>>
     */
    private function all(string $token, string $url, string $key, array $query): array
    {
        $items = [];
        $next = null;

        do {
            $response = Http::withToken($token)
                ->get($url, array_filter([...$query, 'pageToken' => $next]))
                ->throw()
                ->json();

            $items = [...$items, ...($response[$key] ?? [])];
            $next = $response['nextPageToken'] ?? null;
        } while (filled($next));

        return $items;
    }

    /**
     * The branches of a business often share a name, so add the address of those
     * that do.
     *
     * @param  array<string, mixed>  $location
     */
    private function displayName(array $location, int $sameTitle): string
    {
        $title = trim((string) ($location['title'] ?? '')) ?: 'Google Business Profile';

        $address = implode(', ', array_filter([
            $location['storefrontAddress']['addressLines'][0] ?? null,
            $location['storefrontAddress']['locality'] ?? null,
        ]));

        return $sameTitle > 1 && $address !== '' ? "{$title} ({$address})" : $title;
    }
}
