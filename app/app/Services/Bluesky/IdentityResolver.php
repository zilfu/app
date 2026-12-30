<?php

namespace App\Services\Bluesky;

use App\Services\LinkPreview\UrlGuard;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Http;
use InvalidArgumentException;
use RuntimeException;

/**
 * Looks up accounts by their permanent id (DID), which stays the same when
 * their username or server changes.
 */
class IdentityResolver
{
    private const DIRECTORY_URL = 'https://plc.directory';

    /**
     * Bluesky's public API, which needs no token.
     */
    public const PUBLIC_API_URL = 'https://public.api.bsky.app/xrpc';

    public function __construct(private readonly UrlGuard $guard) {}

    /**
     * Get the server that holds the account, and its username.
     *
     * @return array{server: string, handle: string}
     *
     * @throws ConnectionException|RequestException
     */
    public function resolve(string $did): array
    {
        $document = $this->fetch($this->documentUrl($did));

        $server = collect($document['service'] ?? [])
            ->first(fn (mixed $service): bool => is_array($service)
                && in_array($service['id'] ?? null, ['#atproto_pds', "{$did}#atproto_pds"], true)
                && ($service['type'] ?? null) === 'AtprotoPersonalDataServer')['serviceEndpoint'] ?? null;

        if (($document['id'] ?? null) !== $did || ! is_string($server) || ! str_starts_with($server, 'https://')) {
            throw new RuntimeException("The Bluesky account {$did} names no server.");
        }

        $alias = collect($document['alsoKnownAs'] ?? [])
            ->first(fn (mixed $alias): bool => is_string($alias) && str_starts_with($alias, 'at://'));

        return [
            'server' => rtrim($server, '/'),
            'handle' => $alias === null ? $did : substr($alias, strlen('at://')),
        ];
    }

    /**
     * Get the sign-in server that an account's server trusts.
     *
     * @throws ConnectionException|RequestException
     */
    public function signInServer(string $server): ?string
    {
        return $this->fetch("{$server}/.well-known/oauth-protected-resource")['authorization_servers'][0] ?? null;
    }

    /**
     * Get the account's public profile, or null when Bluesky shows none yet.
     *
     * @return array{handle: string, displayName?: string, avatar?: string, followersCount?: int, followsCount?: int, postsCount?: int}|null
     *
     * @throws ConnectionException|RequestException
     */
    public function profile(string $did): ?array
    {
        $response = Http::connectTimeout(5)->timeout(10)->get(self::PUBLIC_API_URL.'/app.bsky.actor.getProfile', ['actor' => $did]);

        return $response->status() === 400 ? null : $response->throw()->json();
    }

    /**
     * Get the id behind a username, or null when nobody has it.
     *
     * @throws ConnectionException|RequestException
     */
    public function didOf(string $handle): ?string
    {
        $response = Http::connectTimeout(5)->timeout(10)->get(self::PUBLIC_API_URL.'/com.atproto.identity.resolveHandle', ['handle' => $handle]);

        return $response->status() === 400 ? null : $response->throw()->json('did');
    }

    /**
     * Anyone can choose these addresses, so they are checked like the ones that
     * users type.
     *
     * @return array<string, mixed>
     */
    private function fetch(string $url): array
    {
        $this->guard->assertFetchable($url);

        return Http::connectTimeout(5)
            ->timeout(10)
            ->withoutRedirecting()
            ->acceptJson()
            ->get($url)
            ->throw()
            ->json() ?? [];
    }

    private function documentUrl(string $did): string
    {
        return match (true) {
            preg_match('/^did:plc:[a-z2-7]{24}$/', $did) === 1 => self::DIRECTORY_URL."/{$did}",
            preg_match('/^did:web:[a-zA-Z0-9.-]+$/', $did) === 1 => 'https://'.substr($did, strlen('did:web:')).'/.well-known/did.json',
            default => throw new InvalidArgumentException("[{$did}] is not a Bluesky account id."),
        };
    }
}
