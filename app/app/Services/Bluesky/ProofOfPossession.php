<?php

namespace App\Services\Bluesky;

use Firebase\JWT\JWT;
use GuzzleHttp\Promise\PromiseInterface;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Psr\Http\Message\RequestInterface;
use Psr\Http\Message\ResponseInterface;

/**
 * Signs requests with a connection's own key (DPoP, RFC 9449), so that a stolen
 * token is of no use without it.
 *
 * A server also wants its latest nonce in the signature. It refuses a request
 * without one and sends the nonce along, so that request is sent once more.
 */
class ProofOfPossession
{
    /**
     * Servers renew their nonces about this often. An old one only costs a
     * second request.
     */
    private const NONCE_MINUTES = 3;

    /**
     * Start a request that is signed with the key. The token, when given, is
     * sent along.
     *
     * Redirects are off, because the signature only holds for one address.
     */
    public function http(SigningKey $key, ?string $accessToken = null): PendingRequest
    {
        return Http::connectTimeout(5)
            ->timeout(30)
            ->withoutRedirecting()
            ->withMiddleware(fn (callable $send): callable => function (RequestInterface $request, array $options) use ($send, $key, $accessToken): PromiseInterface {
                $attempt = fn (): PromiseInterface => $send($this->sign($request, $key, $accessToken), $options)
                    ->then(function (ResponseInterface $response) use ($request): ResponseInterface {
                        $this->rememberNonce($request, $response);

                        return $response;
                    });

                return $attempt()->then(function (ResponseInterface $response) use ($request, $attempt): ResponseInterface|PromiseInterface {
                    if (! $this->wantsNonce($response)) {
                        return $response;
                    }

                    $request->getBody()->rewind();

                    return $attempt();
                });
            });
    }

    private function sign(RequestInterface $request, SigningKey $key, ?string $accessToken): RequestInterface
    {
        $proof = $key->sign(array_filter([
            'jti' => (string) Str::uuid(),
            'iat' => now()->getTimestamp(),
            'htm' => $request->getMethod(),
            'htu' => (string) $request->getUri()->withQuery('')->withFragment(''),
            'nonce' => Cache::get($this->nonceKey($request)),
            'ath' => $accessToken === null ? null : JWT::urlsafeB64Encode(hash('sha256', $accessToken, true)),
        ], fn (mixed $value): bool => $value !== null), [
            'typ' => 'dpop+jwt',
            'jwk' => $key->publicJwk(),
        ]);

        $request = $request->withHeader('DPoP', $proof);

        return $accessToken === null ? $request : $request->withHeader('Authorization', "DPoP {$accessToken}");
    }

    private function rememberNonce(RequestInterface $request, ResponseInterface $response): void
    {
        $nonce = $response->getHeaderLine('DPoP-Nonce');

        if ($nonce !== '') {
            Cache::put($this->nonceKey($request), $nonce, now()->addMinutes(self::NONCE_MINUTES));
        }
    }

    /**
     * Determine if the request was only refused for its nonce. The sign-in
     * server says so in the body, and the account's server in a header.
     */
    private function wantsNonce(ResponseInterface $response): bool
    {
        if (! in_array($response->getStatusCode(), [400, 401], true) || ! $response->hasHeader('DPoP-Nonce')) {
            return false;
        }

        if (str_contains($response->getHeaderLine('WWW-Authenticate'), 'use_dpop_nonce')) {
            return true;
        }

        $body = json_decode((string) $response->getBody(), true);
        $response->getBody()->rewind();

        return is_array($body) && ($body['error'] ?? null) === 'use_dpop_nonce';
    }

    private function nonceKey(RequestInterface $request): string
    {
        return "bluesky:dpop-nonce:{$request->getUri()->getAuthority()}";
    }
}
