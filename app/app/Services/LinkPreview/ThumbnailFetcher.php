<?php

namespace App\Services\LinkPreview;

use Illuminate\Support\Facades\Http;
use Psr\Http\Message\StreamInterface;
use Throwable;

/**
 * Downloads a link card's image, for networks that don't fetch it themselves.
 *
 * Its address can't be trusted, so it follows the same rules as
 * LinkPreviewFetcher.
 */
class ThumbnailFetcher
{
    private const TIMEOUT_SECONDS = 5;

    private const MAX_REDIRECTS = 3;

    /**
     * The types LinkedIn accepts. Others are skipped, and the card goes out
     * without a picture.
     */
    private const MIMES = ['image/jpeg', 'image/png', 'image/gif'];

    public function __construct(private readonly UrlGuard $guard) {}

    /**
     * @return array{bytes: string, mime: string}|null
     */
    public function fetch(string $url, int $maxBytes): ?array
    {
        try {
            $this->guard->assertFetchable($url);

            $response = Http::withOptions([
                'stream' => true,
                'allow_redirects' => [
                    'max' => self::MAX_REDIRECTS,
                    'strict' => true,
                    'referer' => false,
                    'protocols' => ['http', 'https'],
                    'on_redirect' => fn ($request, $response, $uri) => $this->guard->assertFetchable((string) $uri),
                ],
            ])
                ->timeout(self::TIMEOUT_SECONDS)
                ->withHeaders(['Accept' => 'image/*'])
                ->get($url);
        } catch (Throwable) {
            return null;
        }

        if ($response->failed()) {
            return null;
        }

        $mime = strtolower(trim(explode(';', (string) $response->header('Content-Type'))[0]));

        if (! in_array($mime, self::MIMES, true)) {
            return null;
        }

        $bytes = $this->readCapped($response->toPsrResponse()->getBody(), $maxBytes);

        return $bytes !== null ? ['bytes' => $bytes, 'mime' => $mime] : null;
    }

    /**
     * Read the whole image or nothing, because a truncated image is corrupt.
     */
    private function readCapped(StreamInterface $body, int $maxBytes): ?string
    {
        $bytes = '';

        while (! $body->eof()) {
            $chunk = $body->read(8192);

            if ($chunk === '') {
                break;
            }

            $bytes .= $chunk;

            if (strlen($bytes) > $maxBytes) {
                return null;
            }
        }

        return $bytes !== '' ? $bytes : null;
    }
}
