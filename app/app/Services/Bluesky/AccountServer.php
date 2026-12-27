<?php

namespace App\Services\Bluesky;

use App\Models\Account;
use App\Services\LinkPreview\UrlGuard;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\RequestException;

/**
 * The server that holds one connected account and everything it posts.
 */
class AccountServer
{
    private const POSTS = 'app.bsky.feed.post';

    /** @var array{access_token: string, signing_key: string, server: string} */
    private readonly array $session;

    public function __construct(
        private readonly Account $account,
        private readonly ProofOfPossession $proof,
        UrlGuard $guard,
    ) {
        $this->session = json_decode($account->session, true);

        $guard->assertFetchable($this->session['server']);
    }

    public static function for(Account $account): self
    {
        return app(self::class, ['account' => $account]);
    }

    /**
     * Get the id of the server itself, which other services know it by.
     */
    public function did(): string
    {
        return 'did:web:'.parse_url($this->session['server'], PHP_URL_HOST);
    }

    /**
     * @param  array<string, mixed>  $record
     * @return array{uri: string, cid: string}
     *
     * @throws ConnectionException|RequestException
     */
    public function createPost(array $record): array
    {
        return $this->http()
            ->post($this->url('com.atproto.repo.createRecord'), [
                'repo' => $this->account->sid,
                'collection' => self::POSTS,
                'record' => ['$type' => self::POSTS, ...$record],
            ])
            ->throw()
            ->json();
    }

    /**
     * Get one of the account's own posts, or null when it is gone.
     *
     * @return array{uri: string, cid: string, value: array<string, mixed>}|null
     *
     * @throws ConnectionException|RequestException
     */
    public function findPost(string $uri): ?array
    {
        $response = $this->http()->get($this->url('com.atproto.repo.getRecord'), [
            'repo' => $this->account->sid,
            'collection' => self::POSTS,
            'rkey' => basename($uri),
        ]);

        return $response->json('error') === 'RecordNotFound' ? null : $response->throw()->json();
    }

    /**
     * Upload an image, and get the reference that a post names it by.
     *
     * @return array<string, mixed>
     *
     * @throws ConnectionException|RequestException
     */
    public function uploadBlob(string $bytes, string $mime): array
    {
        return $this->http()
            ->timeout(60)
            ->withBody($bytes, $mime)
            ->post($this->url('com.atproto.repo.uploadBlob'))
            ->throw()
            ->json('blob');
    }

    /**
     * Get a token that lets another service upload a file for the account.
     *
     * @throws ConnectionException|RequestException
     */
    public function uploadToken(): string
    {
        return $this->http()
            ->get($this->url('com.atproto.server.getServiceAuth'), [
                'aud' => $this->did(),
                'lxm' => 'com.atproto.repo.uploadBlob',
                'exp' => now()->addMinutes(30)->getTimestamp(),
            ])
            ->throw()
            ->json('token');
    }

    private function http(): PendingRequest
    {
        return $this->proof->http(SigningKey::fromString($this->session['signing_key']), $this->session['access_token']);
    }

    private function url(string $method): string
    {
        return "{$this->session['server']}/xrpc/{$method}";
    }
}
