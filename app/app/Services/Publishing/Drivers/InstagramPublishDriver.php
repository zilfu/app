<?php

namespace App\Services\Publishing\Drivers;

use App\Contracts\PublishDriver;
use App\Enums\AccountCapability;
use App\Enums\MediaType;
use App\Enums\ReplyKind;
use App\Enums\ReplyTargetType;
use App\Exceptions\PostUnpublishableException;
use App\Models\Account;
use App\Services\OAuth\Concerns\DetectsScopeDenial;
use App\Support\PollStatus;
use App\Support\ReplyTarget;
use App\Support\Story;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class InstagramPublishDriver implements PublishDriver
{
    use DetectsScopeDenial;

    /**
     * How long to wait for a video, in seconds. A long one can take minutes, and
     * this leaves the job time to publish it.
     */
    private const VIDEO_WAIT = 480;

    /**
     * How long to wait for anything else. A carousel waits for each of its
     * files in turn.
     */
    private const DEFAULT_WAIT = 120;

    public function replyKind(): ?ReplyKind
    {
        return ReplyKind::Comment;
    }

    /**
     * Post a comment under the account's own media, or reply to an existing
     * comment.
     *
     * Requires instagram_business_manage_comments, which older connections lack
     * until they reconnect. Instagram has no permalink for comments.
     *
     * @param  array{content: string, media: \Illuminate\Support\Collection, topic_tag: ?string}  $payload
     * @return array{id: string, permalink: ?string}
     */
    public function publishReply(Account $account, array $payload, ReplyTarget $target): array
    {
        $session = json_decode($account->session, true);
        $edge = $target->targetType === ReplyTargetType::Comment ? 'replies' : 'comments';

        try {
            $response = Http::post("https://graph.instagram.com/v22.0/{$target->remoteId}/{$edge}", [
                'message' => $payload['content'],
                'access_token' => $session['access_token'],
            ])->throw()->json();
        } catch (\Throwable $e) {
            $this->recordScopeDenial($account, AccountCapability::FirstComment, $e);

            throw $e;
        }

        return ['id' => $response['id'], 'permalink' => null];
    }

    public function publish(Account $account, array $payload, ?string $replyToId = null): array
    {
        $session = json_decode($account->session, true);
        $token = $session['access_token'];
        $sid = $account->sid;

        $media = $payload['media'];

        if ($media->isEmpty()) {
            throw new RuntimeException('Instagram requires at least one photo or video.');
        }

        if (Story::requested($payload['metadata'] ?? null)) {
            return $this->publishStory($sid, $token, $media);
        }

        if ($media->count() === 1) {
            $item = $media->first();
            $isImage = $item->type === MediaType::Image;

            $containerId = $this->createContainer($sid, $token, array_filter([
                'media_type' => $isImage ? 'IMAGE' : 'REELS',
                'caption' => $payload['content'],
                $isImage ? 'image_url' : 'video_url' => $item->url,
            ], fn ($v) => $v !== null));
        } else {
            $itemIds = [];

            foreach ($media as $item) {
                $isImage = $item->type === MediaType::Image;

                $itemId = $this->createContainer($sid, $token, [
                    'media_type' => $isImage ? 'IMAGE' : 'VIDEO',
                    $isImage ? 'image_url' : 'video_url' => $item->url,
                    'is_carousel_item' => true,
                ]);

                $this->waitUntilReady($token, $itemId);
                $itemIds[] = $itemId;
            }

            $containerId = $this->createContainer($sid, $token, array_filter([
                'media_type' => 'CAROUSEL',
                'caption' => $payload['content'],
                'children' => implode(',', $itemIds),
            ], fn ($v) => $v !== null));
        }

        $isReel = $media->count() === 1 && $media->first()->type === MediaType::Video;

        $this->waitUntilReady($token, $containerId, $isReel ? self::VIDEO_WAIT : self::DEFAULT_WAIT);

        $publishedId = $this->publishContainer($sid, $token, $containerId);
        $permalink = $this->fetchPermalink($token, $publishedId);

        return ['id' => $publishedId, 'permalink' => $permalink];
    }

    /**
     * Publish a Story, which has no caption.
     *
     * @param  \Illuminate\Support\Collection<int, \App\Models\Media>  $media
     * @return array{id: string, permalink: ?string}
     */
    private function publishStory(string $sid, string $token, Collection $media): array
    {
        if ($media->count() > 1) {
            throw new PostUnpublishableException('A Story takes one image or video. Remove the others, then schedule the post again.');
        }

        $isImage = $media->first()->type === MediaType::Image;

        $containerId = $this->createContainer($sid, $token, [
            'media_type' => 'STORIES',
            $isImage ? 'image_url' : 'video_url' => $media->first()->url,
        ]);

        $this->waitUntilReady($token, $containerId, $isImage ? self::DEFAULT_WAIT : self::VIDEO_WAIT);

        $publishedId = $this->publishContainer($sid, $token, $containerId);

        return ['id' => $publishedId, 'permalink' => $this->fetchPermalink($token, $publishedId)];
    }

    private function createContainer(string $sid, string $token, array $params): string
    {
        $response = Http::post("https://graph.instagram.com/v22.0/{$sid}/media", [
            ...$params,
            'access_token' => $token,
        ])->throw()->json();

        return $response['id'];
    }

    private function publishContainer(string $sid, string $token, string $containerId): string
    {
        $response = Http::post("https://graph.instagram.com/v22.0/{$sid}/media_publish", [
            'creation_id' => $containerId,
            'access_token' => $token,
        ])->throw()->json();

        return $response['id'];
    }

    private function fetchPermalink(string $token, string $postId): ?string
    {
        $response = Http::get("https://graph.instagram.com/v22.0/{$postId}", [
            'fields' => 'permalink',
            'access_token' => $token,
        ])->throw()->json();

        return $response['permalink'] ?? null;
    }

    private function waitUntilReady(string $token, string $containerId, int $wait = self::DEFAULT_WAIT): void
    {
        $interval = $wait === self::VIDEO_WAIT ? 5 : 2;

        PollStatus::request(fn () => Http::get("https://graph.instagram.com/v22.0/{$containerId}", [
            'fields' => 'status_code,status',
            'access_token' => $token,
        ])->throw()->json())
            ->onResolve(fn (array $r) => match (true) {
                $r['status_code'] === 'FINISHED' => 'success',
                in_array($r['status_code'], ['ERROR', 'EXPIRED']) => 'failed',
                default => null,
            })
            ->onFail(fn (array $r) => throw new RuntimeException(
                "Instagram container {$containerId} failed: {$r['status']}"
            ))
            ->every($interval)
            ->attempts(intdiv($wait, $interval))
            ->timeout(fn () => throw new RuntimeException(
                "Instagram container {$containerId} timed out waiting for FINISHED status"
            ))
            ->start();
    }
}
