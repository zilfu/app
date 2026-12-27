<?php

namespace App\Services\Bluesky;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * Bluesky's sign-in server, and how this app introduces itself to it.
 *
 * Nobody registers an app with Bluesky. It is known by the address of a public
 * file that describes it, and signs with the key whose public half is in there.
 *
 * @see https://atproto.com/specs/oauth
 */
class SignInServer
{
    private const METADATA_MINUTES = 60;

    public function __construct(private readonly ProofOfPossession $proof) {}

    /**
     * Get the server's address, which is also how it names itself.
     */
    public function issuer(): string
    {
        return config('services.bluesky.service');
    }

    /**
     * Get what the public file says about this app. Its address is the app's
     * id.
     *
     * Both come from APP_URL instead of the request, because they have to stay
     * the same.
     *
     * @return array<string, mixed>
     */
    public function clientMetadata(): array
    {
        $key = $this->clientKey();

        return [
            'client_id' => $this->clientId(),
            'client_name' => config('app.name'),
            'client_uri' => $this->appUrl(),
            'application_type' => 'web',
            'grant_types' => ['authorization_code', 'refresh_token'],
            'response_types' => ['code'],
            'redirect_uris' => [$this->redirectUri()],
            'scope' => config('services.bluesky.scopes'),
            'dpop_bound_access_tokens' => true,
            'token_endpoint_auth_method' => 'private_key_jwt',
            'token_endpoint_auth_signing_alg' => 'ES256',
            'jwks' => [
                'keys' => [[...$key->publicJwk(), 'kid' => $key->id(), 'use' => 'sig', 'alg' => 'ES256']],
            ],
        ];
    }

    /**
     * Hand over a sign-in request, and get the page to send the person to.
     *
     * @param  array<string, string>  $params
     *
     * @throws ConnectionException|RequestException
     */
    public function authorizationUrl(array $params, SigningKey $key): string
    {
        $response = $this->post('pushed_authorization_request_endpoint', [
            'response_type' => 'code',
            'redirect_uri' => $this->redirectUri(),
            'scope' => config('services.bluesky.scopes'),
            ...$params,
        ], $key);

        return $this->endpoint('authorization_endpoint').'?'.http_build_query([
            'client_id' => $this->clientId(),
            'request_uri' => $response['request_uri'],
        ]);
    }

    /**
     * @return array<string, mixed>
     *
     * @throws ConnectionException|RequestException
     */
    public function exchangeCode(string $code, string $verifier, SigningKey $key): array
    {
        return $this->post('token_endpoint', [
            'grant_type' => 'authorization_code',
            'code' => $code,
            'redirect_uri' => $this->redirectUri(),
            'code_verifier' => $verifier,
        ], $key);
    }

    /**
     * @return array<string, mixed>
     *
     * @throws ConnectionException|RequestException
     */
    public function refresh(string $refreshToken, SigningKey $key): array
    {
        return $this->post('token_endpoint', [
            'grant_type' => 'refresh_token',
            'refresh_token' => $refreshToken,
        ], $key);
    }

    /**
     * @param  array<string, string>  $data
     * @return array<string, mixed>
     */
    private function post(string $endpoint, array $data, SigningKey $key): array
    {
        return $this->proof->http($key)
            ->asForm()
            ->post($this->endpoint($endpoint), [
                ...$data,
                'client_id' => $this->clientId(),
                'client_assertion_type' => 'urn:ietf:params:oauth:client-assertion-type:jwt-bearer',
                'client_assertion' => $this->clientAssertion(),
            ])
            ->throw()
            ->json();
    }

    /**
     * Prove that this is the app, in place of a client secret.
     */
    private function clientAssertion(): string
    {
        $key = $this->clientKey();
        $now = now()->getTimestamp();

        return $key->sign([
            'iss' => $this->clientId(),
            'sub' => $this->clientId(),
            'aud' => $this->issuer(),
            'jti' => (string) Str::uuid(),
            'iat' => $now,
            'exp' => $now + 60,
        ], ['kid' => $key->id()]);
    }

    private function endpoint(string $name): string
    {
        $metadata = Cache::remember(
            'bluesky:sign-in-server:'.sha1($this->issuer()),
            now()->addMinutes(self::METADATA_MINUTES),
            function (): array {
                $metadata = Http::connectTimeout(5)
                    ->timeout(10)
                    ->withoutRedirecting()
                    ->get($this->issuer().'/.well-known/oauth-authorization-server')
                    ->throw()
                    ->json();

                if (($metadata['issuer'] ?? null) !== $this->issuer()) {
                    throw new RuntimeException('The Bluesky sign-in server describes another server.');
                }

                return $metadata;
            },
        );

        return $metadata[$name] ?? throw new RuntimeException("The Bluesky sign-in server has no {$name}.");
    }

    private function clientKey(): SigningKey
    {
        return SigningKey::fromString((string) config('services.bluesky.private_key'));
    }

    private function clientId(): string
    {
        return $this->appUrl().route('bluesky.client-metadata', absolute: false);
    }

    private function redirectUri(): string
    {
        return $this->appUrl().route('oauth.callback', absolute: false);
    }

    private function appUrl(): string
    {
        return rtrim(config('app.url'), '/');
    }
}
