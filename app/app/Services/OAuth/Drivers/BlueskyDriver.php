<?php

namespace App\Services\OAuth\Drivers;

use App\Contracts\DeclaresRefreshWindow;
use App\Contracts\OAuthDriver;
use App\Exceptions\OAuthConnectRefusedException;
use App\Exceptions\OAuthRefreshException;
use App\Services\Bluesky\IdentityResolver;
use App\Services\Bluesky\SigningKey;
use App\Services\Bluesky\SignInServer;
use App\Services\OAuth\Concerns\VerifiesGrantedScopes;
use App\Services\OAuth\OAuthState;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Str;
use LogicException;
use RuntimeException;
use Throwable;

/**
 * Connects accounts through Bluesky's own sign-in page. Accounts on
 * independently run servers sign in elsewhere, so they can't connect yet.
 */
class BlueskyDriver implements DeclaresRefreshWindow, OAuthDriver
{
    use VerifiesGrantedScopes;

    /**
     * The account that exchange() connected, as its id and username.
     *
     * @var array{did: string, handle: string}|null
     */
    private ?array $connected = null;

    public function __construct(
        private readonly SignInServer $server,
        private readonly IdentityResolver $identities,
    ) {}

    /**
     * Tokens last an hour, so the default margin would renew them before every
     * use. This still outlasts a publish job.
     */
    public function refreshWindowSeconds(): int
    {
        return 900;
    }

    /**
     * Bluesky takes the request from us first, so this fails when it can't be
     * reached.
     *
     * @throws OAuthConnectRefusedException
     */
    public function getAuthUrl(string $state): string
    {
        $verifier = Str::random(64);

        try {
            $key = SigningKey::generate();

            $url = $this->server->authorizationUrl(array_filter([
                'state' => $state,
                'code_challenge' => rtrim(strtr(base64_encode(hash('sha256', $verifier, true)), '+/', '-_'), '='),
                'code_challenge_method' => 'S256',
                // Fills in the account that has to be reconnected.
                'login_hint' => OAuthState::decode($state)['reconnect_sid'],
            ]), $key);
        } catch (Throwable $e) {
            report($e);

            throw new OAuthConnectRefusedException('Bluesky could not be reached. Try again in a few minutes.', previous: $e);
        }

        Cache::put($this->pendingKey($state), Crypt::encrypt([
            'verifier' => $verifier,
            'key' => $key->toString(),
        ]), now()->addMinutes(15));

        return $url;
    }

    public function exchange(string $code, array $stateData = []): array
    {
        $pending = Cache::pull($this->pendingKey($stateData['state'] ?? ''));

        if ($pending === null) {
            throw new RuntimeException('Missing the key and verifier for the Bluesky OAuth flow.');
        }

        if (($stateData['iss'] ?? null) !== $this->server->issuer()) {
            throw new RuntimeException('The Bluesky OAuth callback came from another server.');
        }

        ['verifier' => $verifier, 'key' => $key] = Crypt::decrypt($pending);

        $tokens = $this->server->exchangeCode($code, $verifier, SigningKey::fromString($key));

        $granted = $this->ensureScopesGranted('bluesky', $tokens['scope'] ?? null);
        $account = $this->identities->resolve($tokens['sub']);

        /**
         * The server could name any account, so check that this one really
         * signs in there.
         */
        if ($this->identities->signInServer($account['server']) !== $this->server->issuer()) {
            throw new RuntimeException("The Bluesky account {$tokens['sub']} signs in on another server.");
        }

        $this->connected = ['did' => $tokens['sub'], 'handle' => $account['handle']];

        return [
            'access_token' => $tokens['access_token'],
            'expires_in' => $tokens['expires_in'],
            'refresh_token' => $tokens['refresh_token'] ?? null,
            'granted_scopes' => $granted,
            'session' => [
                'signing_key' => $key,
                'server' => $account['server'],
            ],
        ];
    }

    public function refresh(array $session): array
    {
        if (! isset($session['refresh_token'], $session['signing_key'])) {
            throw new OAuthRefreshException('Bluesky token refresh failed: no refresh token', requiresReconnect: true);
        }

        try {
            $tokens = $this->server->refresh($session['refresh_token'], SigningKey::fromString($session['signing_key']));
        } catch (RequestException $e) {
            $status = $e->response->status();
            $error = $e->response->json('error');

            throw new OAuthRefreshException(
                message: 'Bluesky token refresh failed: '.($error ?? "http_{$status}"),
                requiresReconnect: $status === 400 && $error === 'invalid_grant',
                errorCode: $error,
                responseBody: $e->response->body(),
                previous: $e,
            );
        }

        return array_filter([
            'access_token' => $tokens['access_token'],
            'expires_in' => $tokens['expires_in'],
            'refresh_token' => $tokens['refresh_token'] ?? null,
        ], fn (mixed $value): bool => $value !== null);
    }

    /**
     * Profiles are public and looked up by id. The token can't be asked for it,
     * so this only works for the account that exchange() just connected.
     */
    public function getUserProfile(string $accessToken): array
    {
        if ($this->connected === null) {
            throw new LogicException('Exchange the Bluesky code before reading the profile.');
        }

        $profile = $this->identities->profile($this->connected['did']);

        return [
            'id' => $this->connected['did'],
            'username' => $profile['handle'] ?? $this->connected['handle'],
            'display_name' => ($profile['displayName'] ?? '') ?: null,
            'avatar_url' => $profile['avatar'] ?? null,
        ];
    }

    private function pendingKey(string $state): string
    {
        return 'oauth:bluesky:pending:'.hash('sha256', $state);
    }
}
