<?php

namespace App\Services\LinkPreview;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use InvalidArgumentException;
use Psr\Http\Message\StreamInterface;
use Throwable;

/**
 * Gets the link card for a URL pasted into the composer.
 *
 * The URL can't be trusted, so UrlGuard checks every hop, and the time,
 * redirects and size are limited.
 */
class LinkPreviewFetcher
{
    private const TIMEOUT_SECONDS = 5;

    private const MAX_REDIRECTS = 3;

    private const MAX_BYTES = 512_000;

    private const CACHE_HOURS = 24;

    private const USER_AGENT = 'ZilfuBot/1.0 (+https://zilfu.app; link preview)';

    public function __construct(
        private readonly UrlGuard $guard,
        private readonly MetadataParser $parser,
    ) {}

    /**
     * @return array{url: string, title: ?string, description: ?string, image: ?string, site_name: ?string}|null
     *
     * @throws InvalidArgumentException when the URL must not be fetched
     */
    public function fetch(string $url): ?array
    {
        $this->guard->assertFetchable($url);

        /**
         * Pages without a card are cached too, in an array because a cached
         * null would look like a miss.
         */
        $cached = Cache::remember(
            'link-preview:'.sha1($url),
            now()->addHours(self::CACHE_HOURS),
            fn () => ['preview' => $this->scrape($url)],
        );

        return $cached['preview'];
    }

    /**
     * @return array{url: string, title: ?string, description: ?string, image: ?string, site_name: ?string}|null
     */
    private function scrape(string $url): ?array
    {
        $finalUrl = $url;

        try {
            $response = Http::withOptions([
                'stream' => true,
                'allow_redirects' => [
                    'max' => self::MAX_REDIRECTS,
                    'strict' => true,
                    'referer' => false,
                    'protocols' => ['http', 'https'],
                    'on_redirect' => function ($request, $response, $uri) use (&$finalUrl): void {
                        $this->guard->assertFetchable((string) $uri);
                        $finalUrl = (string) $uri;
                    },
                ],
            ])
                ->timeout(self::TIMEOUT_SECONDS)
                ->withHeaders([
                    'User-Agent' => self::USER_AGENT,
                    'Accept' => 'text/html,application/xhtml+xml',
                ])
                ->get($url);
        } catch (Throwable) {
            return null;
        }

        if ($response->failed()) {
            return null;
        }

        if (! str_contains(strtolower((string) $response->header('Content-Type')), 'html')) {
            return null;
        }

        $html = $this->readCapped($response->toPsrResponse()->getBody());

        if ($html === '') {
            return null;
        }

        return ['url' => $finalUrl, ...$this->parser->parse($html, $finalUrl)];
    }

    /**
     * The metadata lives in the head, so the rest of the page isn't needed.
     */
    private function readCapped(StreamInterface $body): string
    {
        $html = '';

        while (! $body->eof() && strlen($html) < self::MAX_BYTES) {
            $chunk = $body->read(8192);

            if ($chunk === '') {
                break;
            }

            $html .= $chunk;
        }

        return $html;
    }
}
