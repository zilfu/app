<?php

namespace App\Services\Publishing\Drivers;

use App\Contracts\PublishDriver;
use App\Enums\MediaType;
use App\Exceptions\PostUnpublishableException;
use App\Models\Account;
use App\Services\Publishing\Drivers\Concerns\WithoutReplies;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use Throwable;

/**
 * Publishes a video with YouTube's resumable upload: one call opens the
 * session, the other sends the file.
 *
 * Comments need the `youtube.force-ssl` scope, which Zilfu never requests.
 */
class YouTubePublishDriver implements PublishDriver
{
    use WithoutReplies;

    /**
     * YouTube's own limit. PlatformContentLength normally refuses longer text
     * first.
     */
    private const DESCRIPTION_LIMIT = 5000;

    /**
     * The "People & Blogs" category.
     */
    private const DEFAULT_CATEGORY_ID = '22';

    /**
     * The timeouts in seconds, which must add up to less than PublishPost's own
     * timeout.
     *
     * When the job itself times out, its worker is killed and the post stays in
     * Processing without an error.
     */
    private const DOWNLOAD_TIMEOUT = 180;

    private const UPLOAD_TIMEOUT = 240;

    private const CALL_TIMEOUT = 30;

    /**
     * How long an unfinished upload session can be claimed, in seconds. It must
     * outlive the job's three attempts.
     */
    private const RESUME_TTL = 3600;

    private const RESUME_PREFIX = 'youtube-upload:';

    /**
     * These refusals back up YouTubePostShape for posts edited into an
     * impossible state.
     *
     * They throw PostUnpublishableException, so PublishPost fails at once and
     * records the reason instead of retrying.
     */
    public function publish(Account $account, array $payload, ?string $replyToId = null): array
    {
        if ($replyToId !== null) {
            throw new PostUnpublishableException('YouTube cannot publish a thread. Remove the extra parts from this post, or remove the YouTube account from it.');
        }

        $metadata = $payload['metadata'] ?? [];
        $media = $payload['media'];

        $video = $media->firstWhere('type', MediaType::Video)
            ?? throw new PostUnpublishableException('YouTube requires a video. Add a video to this post, or remove the YouTube account from it.');

        if ($media->count() > 1) {
            throw new PostUnpublishableException('YouTube takes one video and nothing else. Remove the other attachments, or remove the YouTube account from this post.');
        }

        $title = trim((string) ($metadata['title'] ?? ''));

        /**
         * Compared with '' because `?:` would treat the title "0" as empty.
         */
        if ($title === '') {
            throw new PostUnpublishableException('YouTube requires a video title.');
        }

        if (preg_match('/[<>]/', $title)) {
            throw new PostUnpublishableException('A YouTube title cannot contain < or >.');
        }

        $description = mb_substr((string) ($payload['content'] ?? ''), 0, self::DESCRIPTION_LIMIT);

        if (preg_match('/[<>]/', $description)) {
            throw new PostUnpublishableException('A YouTube description cannot contain < or >.');
        }

        $token = $this->tokenFor($account);

        /**
         * A field the user cleared arrives absent, so the defaults live here.
         * Private is the safe one, because a public video can't be recalled.
         */
        $privacy = $metadata['privacy_status'] ?? 'private';
        $madeForKids = (bool) ($metadata['made_for_kids'] ?? false);
        $categoryId = (string) ($metadata['category_id'] ?? self::DEFAULT_CATEGORY_ID);

        $mime = $video->mime ?: 'video/mp4';

        $file = $this->downloadToTemporaryFile($video->url);

        try {
            $length = (int) filesize($file);
            $resumeKey = self::RESUME_PREFIX.$account->id.':'.$video->id;

            $claimed = Cache::get($resumeKey);

            if (is_string($claimed) && ($finished = $this->finishedUpload($token, $claimed, $length)) !== null) {
                Cache::forget($resumeKey);

                return $finished;
            }

            $sessionUri = $this->openSession($token, $length, $mime, [
                'snippet' => [
                    'title' => $title,
                    'description' => $description,
                    'categoryId' => $categoryId,
                ],
                'status' => [
                    'privacyStatus' => $privacy,
                    'selfDeclaredMadeForKids' => $madeForKids,
                ],
            ]);

            Cache::put($resumeKey, $sessionUri, self::RESUME_TTL);

            $published = $this->uploadBytes($token, $sessionUri, $file, $mime);

            Cache::forget($resumeKey);

            return $published;
        } finally {
            @unlink($file);
        }
    }

    /**
     * Get the account's access token, or refuse with the real cause.
     *
     * An empty token would earn a 401 and wrongly tell the user to reconnect.
     */
    private function tokenFor(Account $account): string
    {
        $session = json_decode((string) $account->session, true);
        $token = is_array($session) ? ($session['access_token'] ?? null) : null;

        if (! is_string($token) || $token === '') {
            throw new PostUnpublishableException('This YouTube account has no usable access token. Reconnect it and try again.');
        }

        return $token;
    }

    /**
     * Download the video to a temporary file, because it may not fit in the
     * worker's memory.
     */
    private function downloadToTemporaryFile(string $url): string
    {
        $file = tempnam(sys_get_temp_dir(), 'youtube-upload-');

        if ($file === false) {
            throw new RuntimeException('Could not open a temporary file for the video.');
        }

        try {
            Http::timeout(self::DOWNLOAD_TIMEOUT)->sink($file)->get($url)->throw();
        } catch (Throwable $e) {
            @unlink($file);

            throw $e;
        }

        return $file;
    }

    /**
     * Register the video and get the upload session's URL.
     *
     * @param  array<string, mixed>  $resource
     */
    private function openSession(string $token, int $length, string $mime, array $resource): string
    {
        $init = Http::withToken($token)
            ->timeout(self::CALL_TIMEOUT)
            ->withHeaders([
                'X-Upload-Content-Length' => (string) $length,
                'X-Upload-Content-Type' => $mime,
            ])
            ->post('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', $resource)
            ->throw();

        return $init->header('Location')
            ?: throw new RuntimeException('YouTube did not return an upload session.');
    }

    /**
     * Get the video that an earlier attempt already finished uploading, if any.
     *
     * This prevents a retry from uploading a second copy. An unfinished or
     * expired session counts as none.
     *
     * @return array{id: string, permalink: string}|null
     */
    private function finishedUpload(string $token, string $sessionUri, int $length): ?array
    {
        try {
            $response = Http::withToken($token)
                ->timeout(self::CALL_TIMEOUT)
                ->withHeaders(['Content-Range' => "bytes */{$length}"])
                ->withBody('', 'application/octet-stream')
                ->put($sessionUri);
        } catch (Throwable) {
            return null;
        }

        if (! in_array($response->status(), [200, 201], true)) {
            return null;
        }

        $id = $response->json('id');

        return is_string($id) && $id !== '' ? $this->published($id) : null;
    }

    /**
     * Send the file to the session's URL.
     *
     * The HTTP client owns the file handle from here and still reads it after
     * the call, so it must not be closed.
     *
     * @return array{id: string, permalink: string}
     */
    private function uploadBytes(string $token, string $sessionUri, string $file, string $mime): array
    {
        $handle = fopen($file, 'rb');

        if ($handle === false) {
            throw new RuntimeException('Could not read the video that was downloaded for upload.');
        }

        $response = Http::withToken($token)
            ->withBody($handle, $mime)
            ->timeout(self::UPLOAD_TIMEOUT)
            ->put($sessionUri)
            ->throw()
            ->json();

        $id = $response['id'] ?? throw new RuntimeException('YouTube did not return a video id.');

        return $this->published($id);
    }

    /** @return array{id: string, permalink: string} */
    private function published(string $id): array
    {
        return [
            'id' => $id,
            'permalink' => "https://www.youtube.com/watch?v={$id}",
        ];
    }
}
