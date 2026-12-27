<?php

namespace App\Services\Media;

use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;

class MediaSigner
{
    /** How long an upload URL works. */
    public const MINUTES = 15;

    /**
     * Build a signed PUT URL for the user's upload folder, on the bucket or on
     * this server.
     *
     * @return array{upload_url: string, url: string, path: string, expires_at: string}
     */
    public function sign(User $user, string $mime): array
    {
        $key = $this->newKey($user, $mime);
        $expiresAt = now()->addMinutes(self::MINUTES);

        return [
            'upload_url' => config('filesystems.media') === 's3'
                ? $this->bucketUrl($key, $mime, $expiresAt)
                : url(URL::temporarySignedRoute('media.receive', $expiresAt, ['path' => $key], absolute: false)),
            'url' => Storage::disk(config('filesystems.media'))->url($key),
            'path' => $key,
            'expires_at' => $expiresAt->toIso8601String(),
        ];
    }

    /**
     * Get an unused path in the user's upload folder.
     */
    public function newKey(User $user, string $mime): string
    {
        return sprintf('uploads/%d/%s.%s', $user->id, Str::ulid(), $this->extensionFor($mime));
    }

    private function bucketUrl(string $key, string $mime, CarbonInterface $expiresAt): string
    {
        /** @var \Aws\S3\S3Client $client */
        $client = Storage::disk('s3')->getClient();

        $command = $client->getCommand('PutObject', [
            'Bucket' => config('filesystems.disks.s3.bucket'),
            'Key' => $key,
            'ContentType' => $mime,
        ]);

        return (string) $client->createPresignedRequest($command, $expiresAt)->getUri();
    }

    private function extensionFor(string $mime): string
    {
        return match ($mime) {
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/webp' => 'webp',
            'video/mp4' => 'mp4',
            'video/quicktime' => 'mov',
            'application/pdf' => 'pdf',
        };
    }
}
