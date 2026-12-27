<?php

namespace App\Services\Bluesky;

use App\Exceptions\PostUnpublishableException;
use App\Models\Media;
use App\Support\PollStatus;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use RuntimeException;

/**
 * Uploads a video through Bluesky's video service, which prepares it and hands
 * it to the account's server.
 */
class VideoUploader
{
    private const SERVICE_URL = 'https://video.bsky.app/xrpc';

    private const PART_TIMEOUT = 120;

    /**
     * The refusals that the same video would get again.
     *
     * @var list<string>
     */
    private const FINAL_ERRORS = [
        'UnsupportedContentType',
        'VideoTooLarge',
        'VideoTooLong',
        'BadAspectRatio',
        'DailyLimitExceeded',
        'UploadForbidden',
    ];

    /** @var list<string> */
    private const FINAL_FAILURES = [
        'validation_failure',
        'encoding_failure',
        'pds_upload_unsupported_blob_size',
    ];

    /**
     * Upload the file, and get the reference that a post names it by.
     *
     * @return array<string, mixed>
     *
     * @throws ConnectionException|RequestException|PostUnpublishableException
     */
    public function upload(AccountServer $server, Media $media, string $file): array
    {
        $token = $server->uploadToken();

        $upload = $this->checked(Http::withToken($token)->post(self::SERVICE_URL.'/app.bsky.video.startUpload', [
            'sizeBytes' => (int) filesize($file),
            'mimeType' => $media->mime ?: 'video/mp4',
        ]))->json();

        $this->uploadParts($token, $upload['jobId'], $upload['partSizeBytes'], $file);

        $finished = $this->checked(Http::withToken($token)->post(self::SERVICE_URL.'/app.bsky.video.finishUpload', [
            'jobId' => $upload['jobId'],
        ]))->json();

        return $this->waitForBlob($finished['completedJobId']);
    }

    private function uploadParts(string $token, string $jobId, int $partSize, string $file): void
    {
        $handle = fopen($file, 'rb')
            ?: throw new RuntimeException('Could not read the video that was downloaded for upload.');

        try {
            for ($number = 1; ($part = (string) fread($handle, $partSize)) !== ''; $number++) {
                $query = http_build_query(['jobId' => $jobId, 'partNumber' => $number]);

                $this->checked(Http::withToken($token)
                    ->timeout(self::PART_TIMEOUT)
                    ->withBody($part, 'application/octet-stream')
                    ->post(self::SERVICE_URL."/app.bsky.video.uploadPart?{$query}"));
            }
        } finally {
            fclose($handle);
        }
    }

    /**
     * Wait until the video is processed. Its reference counts more than its
     * state, because a video that was uploaded before can come back as failed
     * with one.
     *
     * @return array<string, mixed>
     */
    private function waitForBlob(string $jobId): array
    {
        return PollStatus::request(fn (): array => Http::get(self::SERVICE_URL.'/app.bsky.video.getJobStatus', ['jobId' => $jobId])
            ->throw()
            ->json('jobStatus'))
            ->onResolve(fn (array $status): ?string => match (true) {
                isset($status['blob']) => 'success',
                $status['state'] === 'JOB_STATE_FAILED' => 'failed',
                default => null,
            })
            ->onSuccess(fn (array $status): array => $status['blob'])
            ->onFail(fn (array $status) => throw $this->failure($status))
            ->every(5)
            ->attempts(54)
            ->timeout(fn () => throw new RuntimeException("Bluesky timed out processing video {$jobId}"))
            ->start();
    }

    /**
     * @param  array<string, mixed>  $status
     */
    private function failure(array $status): RuntimeException
    {
        $reason = $status['message'] ?? $status['error'] ?? $status['failureCode'] ?? 'unknown';

        return in_array($status['failureCode'] ?? null, self::FINAL_FAILURES, true)
            ? new PostUnpublishableException("Bluesky could not process this video: {$reason}")
            : new RuntimeException("Bluesky video failed: {$reason}");
    }

    /**
     * @throws RequestException|PostUnpublishableException
     */
    private function checked(Response $response): Response
    {
        if (in_array($response->json('error'), self::FINAL_ERRORS, true)) {
            throw new PostUnpublishableException('Bluesky refused this video: '.($response->json('message') ?? $response->json('error')));
        }

        return $response->throw();
    }
}
