<?php

namespace App\Services\Media;

use App\Enums\MediaType;
use App\Exceptions\MediaDownloadException;
use App\Models\User;
use App\Services\LinkPreview\UrlGuard;
use Carbon\CarbonInterface;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use InvalidArgumentException;
use Psr\Http\Message\StreamInterface;
use RuntimeException;

/**
 * Copies a file from a link into the user's upload folder, as if they had
 * uploaded it.
 *
 * The link can't be trusted, so UrlGuard checks every hop, and the time,
 * redirects and size are limited.
 */
class MediaDownloader
{
    private const MAX_REDIRECTS = 5;

    /** How long the server may stay silent. */
    private const IDLE_SECONDS = 30;

    private const CHUNK_BYTES = 1024 * 1024;

    public function __construct(
        private readonly UrlGuard $guard,
        private readonly MediaSigner $signer,
        private readonly MediaLimits $limits,
    ) {}

    /**
     * @return array{url: string, type: string, name: string|null}
     *
     * @throws MediaDownloadException when the link leads to no file we can use
     */
    public function download(string $url, User $user, CarbonInterface $deadline): array
    {
        $file = tempnam(sys_get_temp_dir(), 'media-download-');

        if ($file === false) {
            throw new RuntimeException('Could not open a temporary file for the download.');
        }

        try {
            $this->fetch($url, $file, $deadline);

            return $this->store($url, $file, $user);
        } finally {
            @unlink($file);
        }
    }

    private function fetch(string $url, string $file, CarbonInterface $deadline): void
    {
        try {
            $this->guard->assertFetchable($url);

            $response = Http::withOptions([
                'stream' => true,
                'read_timeout' => self::IDLE_SECONDS,
                'allow_redirects' => [
                    'max' => self::MAX_REDIRECTS,
                    'strict' => true,
                    'referer' => false,
                    'protocols' => ['http', 'https'],
                    'on_redirect' => fn ($request, $response, $uri) => $this->guard->assertFetchable((string) $uri),
                ],
            ])
                ->connectTimeout(self::IDLE_SECONDS)
                ->timeout(self::IDLE_SECONDS)
                ->get($url);
        } catch (InvalidArgumentException|ConnectionException) {
            throw new MediaDownloadException('An image or video could not be downloaded, because its link does not work.');
        }

        if ($response->failed()) {
            throw new MediaDownloadException(sprintf(
                'An image or video could not be downloaded, because its link has stopped working (error %d).',
                $response->status(),
            ));
        }

        $this->copy($response->toPsrResponse()->getBody(), $file, $deadline);
    }

    private function copy(StreamInterface $body, string $file, CarbonInterface $deadline): void
    {
        $maximum = (int) config('media.limits.video.max_bytes');
        $target = fopen($file, 'wb') ?: throw new RuntimeException('Could not write the download.');
        $size = 0;

        try {
            while (! $body->eof()) {
                $chunk = $body->read(self::CHUNK_BYTES);

                if ($chunk === '') {
                    break;
                }

                $size += strlen($chunk);

                if ($size > $maximum) {
                    throw new MediaDownloadException(sprintf(
                        'An image or video is larger than %d MB, which is more than we accept.',
                        intdiv($maximum, 1024 * 1024),
                    ));
                }

                if ($deadline->isPast()) {
                    throw new MediaDownloadException('An image or video took too long to download.');
                }

                fwrite($target, $chunk);
            }
        } finally {
            fclose($target);
        }

        $expected = $body->getSize();

        // A server that goes silent ends the loop before the end of the file.
        if ($size === 0 || ! $body->eof() || ($expected !== null && $size < $expected)) {
            throw new MediaDownloadException('An image or video could not be downloaded completely.');
        }
    }

    /**
     * @return array{url: string, type: string, name: string|null}
     */
    private function store(string $url, string $file, User $user): array
    {
        // The type comes from the file, because the server may name any.
        $mime = (string) (new \finfo(FILEINFO_MIME_TYPE))->file($file);

        if (! in_array($mime, (array) config('media.limits.mimes'), true)) {
            throw new MediaDownloadException(str_starts_with($mime, 'text/')
                ? 'A media link opens a web page instead of an image or video.'
                : "A media link leads to a {$mime} file. Use JPEG, PNG, WebP, MP4, MOV or PDF.");
        }

        $violation = $this->limits->uploadViolation((int) filesize($file), $mime);

        if ($violation !== null) {
            throw new MediaDownloadException($violation);
        }

        $key = $this->signer->newKey($user, $mime);
        $disk = Storage::disk(config('filesystems.media'));
        $stream = fopen($file, 'rb') ?: throw new RuntimeException('Could not read the download.');

        try {
            if (! $disk->writeStream($key, $stream, ['ContentType' => $mime])) {
                throw new RuntimeException('Could not store the download.');
            }
        } finally {
            if (is_resource($stream)) {
                fclose($stream);
            }
        }

        return [
            'url' => $disk->url($key),
            'type' => MediaType::fromMime($mime)->value,
            'name' => $this->name($url),
        ];
    }

    private function name(string $url): ?string
    {
        $name = rawurldecode(basename((string) parse_url($url, PHP_URL_PATH)));

        return pathinfo($name, PATHINFO_EXTENSION) !== '' && mb_check_encoding($name, 'UTF-8')
            ? mb_substr($name, 0, 255)
            : null;
    }
}
