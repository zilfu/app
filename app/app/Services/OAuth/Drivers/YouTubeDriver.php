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

class YouTubeDriver implements DeclaresRefreshWindow, InspectsGrantedScopes, OAuthDriver
{
    use VerifiesGrantedScopes;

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
            Log::warning('YouTube scope inspection failed', [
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
            'client_id' => config('services.youtube.client_id'),
            'redirect_uri' => config('services.youtube.redirect_uri'),
            'response_type' => 'code',
            'scope' => config('services.youtube.scopes'),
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
            'client_id' => config('services.youtube.client_id'),
            'client_secret' => config('services.youtube.client_secret'),
            'code' => $code,
            'grant_type' => 'authorization_code',
            'redirect_uri' => config('services.youtube.redirect_uri'),
        ])->throw()->json();

        if (! isset($response['access_token'])) {
            throw new \RuntimeException('YouTube token exchange failed: '.($response['error'] ?? 'missing access_token'));
        }

        if (! isset($response['refresh_token'])) {
            throw new OAuthConnectRefusedException('YouTube did not return a refresh token. Reconnect and approve the Google consent screen again.');
        }

        if (blank($response['expires_in'] ?? null)) {
            throw new OAuthConnectRefusedException('YouTube returned a token with no expiry. Try connecting the account again.');
        }

        $granted = $this->ensureScopesGranted('youtube', $response['scope'] ?? null);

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
                'client_id' => config('services.youtube.client_id'),
                'client_secret' => config('services.youtube.client_secret'),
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
                message: 'YouTube token refresh failed: malformed response',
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

    /**
     * Get the channel's profile.
     *
     * The username is the channel's handle, or its id when it has none, because
     * profile links are built from it. The channel's title goes in
     * `display_name`.
     */
    public function getUserProfile(string $accessToken): array
    {
        $response = Http::withToken($accessToken)
            ->get('https://www.googleapis.com/youtube/v3/channels', [
                'part' => 'snippet',
                'mine' => 'true',
            ])->throw()->json();

        $channel = $response['items'][0] ?? throw new OAuthConnectRefusedException('This Google account has no YouTube channel. Create one on YouTube, then connect it here.');

        $handle = ltrim((string) ($channel['snippet']['customUrl'] ?? ''), '@');
        $username = $handle === '' ? $channel['id'] : $handle;
        $title = trim((string) ($channel['snippet']['title'] ?? ''));

        return [
            'id' => $channel['id'],
            'username' => $username,
            'display_name' => $title === '' ? $username : $title,
            'avatar_url' => $channel['snippet']['thumbnails']['default']['url'] ?? null,
        ];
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
            message: 'YouTube token refresh failed: '.($errorCode ?? 'http_'.($status ?? 'unknown')),
            requiresReconnect: $requiresReconnect,
            errorCode: $errorCode,
            responseBody: $rawBody,
            previous: $e,
        );
    }
}
