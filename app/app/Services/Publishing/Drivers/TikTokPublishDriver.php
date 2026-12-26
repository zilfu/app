<?php

namespace App\Services\Publishing\Drivers;

use App\Contracts\PublishDriver;
use App\Enums\MediaType;
use App\Exceptions\PostUnpublishableException;
use App\Exceptions\TikTokRateLimitedException;
use App\Models\Account;
use App\Models\Media;
use App\Services\Media\VideoDuration;
use App\Services\Publishing\Drivers\Concerns\WithoutReplies;
use App\Services\Publishing\TikTokRateLimiter;
use App\Support\PollStatus;
use App\Support\TikTokPublishId;
use Closure;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class TikTokPublishDriver implements PublishDriver
{
    use WithoutReplies;

    private const PUBLISH_FINGERPRINT = 'tiktok_publish_fingerprint';

    private const PUBLISH_ID = 'tiktok_publish_id';

    /**
     * The longest video, in seconds, that every TikTok account can post.
     */
    private const DURATION_FOR_EVERYONE = 180;

    /**
     * TikTok's publish id names an upload, not a video, so it is stored as
     * metadata. The video id only exists once a public post passes moderation.
     */
    public function publish(Account $account, array $payload, ?string $replyToId = null): array
    {
        $session = json_decode($account->session, true);
        $token = $session['access_token'];
        $media = $payload['media'];
        $metadata = $payload['metadata'] ?? [];
        $privacyLevel = filled($metadata['privacy_level'] ?? null)
            ? $metadata['privacy_level']
            : 'SELF_ONLY';

        if ($media->isEmpty()) {
            throw new RuntimeException('TikTok requires at least one photo or video.');
        }

        /**
         * TikTok refuses branded content on a private post, and an empty
         * privacy level falls back to private.
         */
        if (($metadata['branded_content'] ?? false) && $privacyLevel === 'SELF_ONLY') {
            throw new RuntimeException('TikTok does not allow branded content on a private post. Choose a privacy level other than Private.');
        }

        $checkpoint = $payload['checkpoint'] ?? null;
        $firstItem = $media->first();
        $body = $firstItem->type === MediaType::Video
            ? $this->videoBody($firstItem->url, $payload['content'], $privacyLevel, $metadata)
            : $this->photoBody($media, $payload['content'], $privacyLevel, $metadata);
        $fingerprint = hash('sha256', json_encode($body, JSON_THROW_ON_ERROR));

        /**
         * Save the publish id before polling, so a failure there never
         * publishes the post twice.
         */
        $publishId = filled($metadata[self::PUBLISH_ID] ?? null)
            && $this->matchesCheckpoint($body, $metadata, $fingerprint)
            ? (string) $metadata[self::PUBLISH_ID]
            : null;

        if ($publishId === null) {
            if ($firstItem->type === MediaType::Video) {
                $this->assertDurationAllowed($account, $token, $firstItem);
            }

            $publishId = $firstItem->type === MediaType::Video
                ? $this->initializeVideo($account, $token, $body)
                : $this->initializePhotos($account, $token, $body);

            if ($checkpoint instanceof Closure) {
                $checkpoint([
                    self::PUBLISH_ID => $publishId,
                    self::PUBLISH_FINGERPRINT => $fingerprint,
                ]);
            }
        }

        return [
            'id' => $this->waitUntilPublished($account, $token, $publishId, $checkpoint),
            'permalink' => null,
            'metadata' => [
                self::PUBLISH_ID => $publishId,
                self::PUBLISH_FINGERPRINT => $fingerprint,
            ],
        ];
    }

    /**
     * Determine if the accepted upload is still for the same content.
     *
     * Older photo uploads sent the caption as the title.
     *
     * @param  array<string, mixed>  $body
     * @param  array<string, mixed>  $metadata
     */
    private function matchesCheckpoint(array $body, array $metadata, string $fingerprint): bool
    {
        $saved = (string) ($metadata[self::PUBLISH_FINGERPRINT] ?? '');

        if (hash_equals($saved, $fingerprint)) {
            return true;
        }

        if (($body['media_type'] ?? null) !== 'PHOTO' || filled($metadata['title'] ?? null)) {
            return false;
        }

        $info = $body['post_info'];
        $caption = $info['description'];
        unset($info['description']);
        $body['post_info'] = ['title' => $caption, ...$info];

        return hash_equals($saved, hash('sha256', json_encode($body, JSON_THROW_ON_ERROR)));
    }

    /**
     * Refuse a video that is longer than TikTok lets this account post.
     *
     * TikTok sets this for each account, so MediaLimits can't check it. Without
     * an answer, the video goes out and TikTok decides.
     */
    private function assertDurationAllowed(Account $account, string $token, Media $video): void
    {
        $duration = $video->metadata['duration'] ?? null;

        if (! is_numeric($duration) || (float) $duration <= self::DURATION_FOR_EVERYONE) {
            return;
        }

        $maximum = $this->request($account, $token, 'creator_info/query', [])
            ->json('data.max_video_post_duration_sec');

        if (! is_numeric($maximum) || (float) $duration <= (float) $maximum) {
            return;
        }

        throw new PostUnpublishableException(sprintf(
            'This video runs %s, but TikTok only lets this account post videos of up to %s. Trim it and upload it again.',
            VideoDuration::format((float) $duration),
            VideoDuration::format((float) $maximum),
        ));
    }

    /** @param  array<string, mixed>  $body */
    private function initializeVideo(Account $account, string $token, array $body): string
    {
        $response = $this->request($account, $token, 'video/init', $body)
            ->throw()
            ->json();

        return $response['data']['publish_id'];
    }

    /** @param  array<string, mixed>  $body */
    private function initializePhotos(Account $account, string $token, array $body): string
    {
        $response = $this->request($account, $token, 'content/init', $body)
            ->throw()
            ->json();

        return $response['data']['publish_id'];
    }

    /**
     * @param  array<string, mixed>  $metadata
     * @return array<string, mixed>
     */
    private function videoBody(string $videoUrl, ?string $content, string $privacyLevel, array $metadata): array
    {
        return [
            'post_info' => [
                'title' => $content ?? '',
                'privacy_level' => $privacyLevel,
                'disable_comment' => ! ($metadata['allow_comments'] ?? true),
                'disable_duet' => ! ($metadata['allow_duet'] ?? true),
                'disable_stitch' => ! ($metadata['allow_stitch'] ?? true),
                'brand_content_toggle' => (bool) ($metadata['branded_content'] ?? false),
                'brand_organic_toggle' => (bool) ($metadata['brand_organic'] ?? false),
            ],
            'source_info' => [
                'source' => 'PULL_FROM_URL',
                'video_url' => $videoUrl,
            ],
        ];
    }

    /**
     * @param  Collection<int, \App\Models\Media>  $media
     * @param  array<string, mixed>  $metadata
     * @return array<string, mixed>
     */
    private function photoBody(Collection $media, ?string $content, string $privacyLevel, array $metadata): array
    {
        $title = $metadata['title'] ?? '';

        if (strlen(mb_convert_encoding($title, 'UTF-16LE', 'UTF-8')) / 2 > 90) {
            throw new PostUnpublishableException('A TikTok photo title cannot exceed 90 characters (emoji may count as two).');
        }

        if (strlen(mb_convert_encoding($content ?? '', 'UTF-16LE', 'UTF-8')) / 2 > 4000) {
            throw new PostUnpublishableException('A TikTok photo caption cannot exceed 4000 characters (emoji may count as two).');
        }

        return [
            'post_info' => [
                ...(filled($title) ? ['title' => $title] : []),
                'description' => $content ?? '',
                'privacy_level' => $privacyLevel,
                'disable_comment' => ! ($metadata['allow_comments'] ?? true),
                'brand_content_toggle' => (bool) ($metadata['branded_content'] ?? false),
                'brand_organic_toggle' => (bool) ($metadata['brand_organic'] ?? false),
            ],
            'source_info' => [
                'source' => 'PULL_FROM_URL',
                'photo_images' => $media->map(fn ($item) => $item->url)->values()->all(),
                'photo_cover_index' => 0,
            ],
            'post_mode' => 'DIRECT_POST',
            'media_type' => 'PHOTO',
        ];
    }

    /**
     * Get the published video's id, or null for private posts and posts still
     * in moderation.
     */
    private function waitUntilPublished(Account $account, string $token, string $publishId, ?Closure $checkpoint = null): ?string
    {
        return PollStatus::request(fn () => $this->fetchPublishStatus($account, $token, $publishId))
            ->onResolve(fn (array $r) => match ($r['data']['status'] ?? null) {
                'PUBLISH_COMPLETE' => 'success',
                'FAILED' => 'failed',
                default => null,
            })
            ->onFail(function (array $r) use ($checkpoint, $publishId) {
                if ($checkpoint !== null) {
                    $checkpoint([
                        self::PUBLISH_ID => null,
                        self::PUBLISH_FINGERPRINT => null,
                    ]);
                }

                throw new RuntimeException(
                    "TikTok publish {$publishId} failed: ".($r['data']['fail_reason'] ?? 'unknown')
                );
            })
            ->onSuccess(fn (array $r) => TikTokPublishId::videoId($r))
            ->every(5)
            ->attempts(60)
            ->timeout(fn () => throw new RuntimeException(
                "TikTok publish {$publishId} timed out waiting for PUBLISH_COMPLETE status"
            ))
            ->start();
    }

    /** @return array<string, mixed> */
    private function fetchPublishStatus(Account $account, string $token, string $publishId): array
    {
        $response = $this->request($account, $token, 'status/fetch', [
            'publish_id' => $publishId,
        ]);

        /**
         * A new publish id can be unknown to TikTok for a moment, so keep
         * polling instead of uploading again.
         */
        if ($response->serverError() || $this->publishIdIsPendingPropagation($response)) {
            return [];
        }

        return $response->throw()->json();
    }

    /** @param array<string, mixed> $body */
    private function request(Account $account, string $token, string $endpoint, array $body): Response
    {
        $limiter = app(TikTokRateLimiter::class);
        $limiter->acquire($account, $endpoint);

        $response = Http::withToken($token)
            // An empty array would be encoded as [], which is not a JSON object.
            ->post('https://open.tiktokapis.com/v2/post/publish/'.$endpoint.'/', $body === [] ? (object) [] : $body);

        if ($response->status() === 429) {
            throw new TikTokRateLimitedException(
                $limiter->cooldown($account, $endpoint, $response->header('Retry-After'))
            );
        }

        return $response;
    }

    private function publishIdIsPendingPropagation(Response $response): bool
    {
        return $response->status() === 400
            && in_array('invalid_publish_id', [
                $response->json('error.code'),
                $response->json('error.message'),
            ], true);
    }
}
