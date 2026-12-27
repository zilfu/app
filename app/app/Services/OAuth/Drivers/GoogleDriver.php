<?php

namespace App\Services\OAuth\Drivers;

use App\Contracts\DeclaresRefreshWindow;
use App\Contracts\InspectsGrantedScopes;
use App\Contracts\OAuthDriver;
use App\Exceptions\OAuthConnectRefusedException;
use App\Exceptions\OAuthRefreshException;
use App\Models\Account;
use App\Services\OAuth\Concerns\VerifiesGrantedScopes;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Signs in with Google, for the networks that Google runs. Each has its own keys
 * and scopes.
 */
abstract class GoogleDriver implements DeclaresRefreshWindow, InspectsGrantedScopes, OAuthDriver
{
    use VerifiesGrantedScopes;

    /**
     * Get the network's id, which its keys and name are configured under.
     */
    abstract protected function social(): string;

    /**
     * Google's tokens last an hour, so the default margin would renew them on
     * every use. Fifteen minutes still outlasts PublishPost's timeout.
     */
    public function refreshWindowSeconds(): int
    {
        return 900;
    }

    /**
     * Google returns the complete scope list of a live token.
     *
     * Any other answer leaves the account Unknown, because a network error
     * doesn't mean a permission was withdrawn.
     */
    public function inspectScopes(Account $account): array
    {
        $unknown = ['granted' => null, 'denied' => []];

        $session = json_decode($account->session, true);
        $token = $session['access_token'] ?? null;

        if (! is_string($token)) {
            return $unknown;
        }

        try {
            $body = Http::get('https://oauth2.googleapis.com/tokeninfo', [
                'access_token' => $token,
            ])->throw()->json();
        } catch (\Throwable $e) {
            Log::warning("{$this->platformName()} scope inspection failed", [
                'account_id' => $account->id,
                'message' => $e->getMessage(),
            ]);

            return $unknown;
        }

        $scopes = $this->normalizeScopes($body['scope'] ?? null);

        if ($scopes === []) {
            return $unknown;
        }

        return ['granted' => $scopes, 'denied' => []];
    }

    /**
     * Google only issues a refresh token with access_type=offline, and only
     * repeats it for a returning user with prompt=consent.
     *
     * Without either one, the connection would stop working after an hour.
     */
    public function getAuthUrl(string $state): string
    {
        $params = http_build_query([
            'client_id' => $this->config('client_id'),
            'redirect_uri' => $this->config('redirect_uri'),
            'response_type' => 'code',
            'scope' => $this->config('scopes'),
            'state' => $state,
            'access_type' => 'offline',
            'prompt' => 'consent',
        ]);

        return "https://accounts.google.com/o/oauth2/v2/auth?{$params}";
    }

    /**
     * Refuse a connection without a refresh token, because storing it would
     * overwrite the working token of an existing account.
     *
     * OAuthConnectRefusedException is the only type whose message reaches the
     * user.
     */
    public function exchange(string $code, array $stateData = []): array
    {
        $response = Http::asForm()->post('https://oauth2.googleapis.com/token', [
            'client_id' => $this->config('client_id'),
            'client_secret' => $this->config('client_secret'),
            'code' => $code,
            'grant_type' => 'authorization_code',
            'redirect_uri' => $this->config('redirect_uri'),
        ])->throw()->json();

        if (! isset($response['access_token'])) {
            throw new \RuntimeException("{$this->platformName()} token exchange failed: ".($response['error'] ?? 'missing access_token'));
        }

        if (! isset($response['refresh_token'])) {
            throw new OAuthConnectRefusedException("{$this->platformName()} did not return a refresh token. Reconnect and approve the Google consent screen again.");
        }

        if (blank($response['expires_in'] ?? null)) {
            throw new OAuthConnectRefusedException("{$this->platformName()} returned a token with no expiry. Try connecting the account again.");
        }

        $granted = $this->ensureScopesGranted($this->social(), $response['scope'] ?? null);

        return [
            'access_token' => $response['access_token'],
            'expires_in' => $response['expires_in'],
            'refresh_token' => $response['refresh_token'],
            'granted_scopes' => $granted,
        ];
    }

    /**
     * Google doesn't rotate refresh tokens, so a null one is dropped and the
     * stored one is kept.
     *
     * Only that key is filtered: dropping every falsy value would also remove
     * `expires_in: 0`, which OAuthManager needs.
     */
    public function refresh(array $session): array
    {
        try {
            $response = Http::asForm()->post('https://oauth2.googleapis.com/token', [
                'client_id' => $this->config('client_id'),
                'client_secret' => $this->config('client_secret'),
                'refresh_token' => $session['refresh_token'],
                'grant_type' => 'refresh_token',
            ])->throw();
        } catch (RequestException $e) {
            throw $this->mapRefreshException($e);
        }

        $body = $response->json();

        /**
         * A 200 without either field is not a token.
         */
        if (blank($body['access_token'] ?? null) || blank($body['expires_in'] ?? null)) {
            throw new OAuthRefreshException(
                message: "{$this->platformName()} token refresh failed: malformed response",
                requiresReconnect: false,
                responseBody: $response->body(),
            );
        }

        $tokens = [
            'access_token' => $body['access_token'],
            'expires_in' => $body['expires_in'],
        ];

        if (($body['refresh_token'] ?? null) !== null) {
            $tokens['refresh_token'] = $body['refresh_token'];
        }

        return $tokens;
    }

    private function config(string $key): mixed
    {
        return config("services.{$this->social()}.{$key}");
    }

    private function platformName(): string
    {
        return config("oauth.platform_names.{$this->social()}");
    }

    private function mapRefreshException(RequestException $e): OAuthRefreshException
    {
        $response = $e->response;
        $body = $response instanceof Response ? $response->json() : null;
        $errorCode = is_array($body) ? ($body['error'] ?? null) : null;
        $rawBody = $response instanceof Response ? $response->body() : null;
        $status = $response?->status();

        $requiresReconnect = $status === 400
            && in_array($errorCode, ['invalid_grant', 'invalid_request'], true);

        return new OAuthRefreshException(
            message: "{$this->platformName()} token refresh failed: ".($errorCode ?? 'http_'.($status ?? 'unknown')),
            requiresReconnect: $requiresReconnect,
            errorCode: $errorCode,
            responseBody: $rawBody,
            previous: $e,
        );
    }
}
