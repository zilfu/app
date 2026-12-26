<?php

namespace App\Services\Publishing\Drivers;

use App\Contracts\PublishDriver;
use App\Enums\AccountCapability;
use App\Enums\MediaType;
use App\Enums\ReplyKind;
use App\Exceptions\PostUnpublishableException;
use App\Models\Account;
use App\Services\OAuth\Concerns\DetectsScopeDenial;
use App\Support\PollStatus;
use App\Support\ReplyTarget;
use App\Support\Story;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class FacebookPublishDriver implements PublishDriver
{
    use DetectsScopeDenial;

    /**
     * How long Facebook gets to answer, in seconds, while it may still be
     * fetching the video. Giving up early would make the retry post it twice.
     */
    private const VIDEO_TIMEOUT = 330;

    public function replyKind(): ?ReplyKind
    {
        return ReplyKind::Comment;
    }

    /**
     * Post a comment under the page's own post, or reply to an existing
     * comment. Facebook uses the same endpoint for both.
     *
     * Requires pages_manage_engagement, which pages imported earlier lack until
     * they are imported again.
     *
     * @param  array{content: string, media: \Illuminate\Support\Collection, topic_tag: ?string}  $payload
     * @return array{id: string, permalink: ?string}
     */
    public function publishReply(Account $account, array $payload, ReplyTarget $target): array
    {
        $session = json_decode($account->session, true);
        $token = $session['access_token'];

        try {
            $response = Http::asForm()->post("https://graph.facebook.com/v22.0/{$target->remoteId}/comments", [
                'message' => $payload['content'],
                'access_token' => $token,
            ])->throw()->json();
        } catch (\Throwable $e) {
            $this->recordScopeDenial($account, AccountCapability::FirstComment, $e);

            throw $e;
        }

        return [
            'id' => $response['id'],
            'permalink' => $this->fetchPermalink($token, $response['id']),
        ];
    }

    public function publish(Account $account, array $payload, ?string $replyToId = null): array
    {
        $session = json_decode($account->session, true);
        $token = $session['access_token'];
        $pageId = $account->sid;
        $media = $payload['media'];

        if (Story::requested($payload['metadata'] ?? null)) {
            return $this->publishStory($pageId, $token, $media);
        }

        if ($media->isEmpty()) {
            return $this->publishText($pageId, $token, $payload['content']);
        }

        $firstItem = $media->first();

        if ($media->count() === 1 && $firstItem->type === MediaType::Video) {
            return $this->publishVideo($pageId, $token, $firstItem->url, $payload['content']);
        }

        if ($media->count() === 1 && $firstItem->type === MediaType::Image) {
            return $this->publishSingleImage($pageId, $token, $firstItem->url, $payload['content']);
        }

        return $this->publishMultipleImages($pageId, $token, $media, $payload['content']);
    }

    /** @return array{id: string, permalink: ?string} */
    private function publishText(string $pageId, string $token, ?string $content): array
    {
        $response = Http::asForm()->post("https://graph.facebook.com/v22.0/{$pageId}/feed", [
            'message' => $content ?? '',
            'access_token' => $token,
        ])->throw()->json();

        return [
            'id' => $response['id'],
            'permalink' => $this->fetchPermalink($token, $response['id']),
        ];
    }

    /** @return array{id: string, permalink: ?string} */
    private function publishSingleImage(string $pageId, string $token, string $imageUrl, ?string $content): array
    {
        $response = Http::asForm()->post("https://graph.facebook.com/v22.0/{$pageId}/photos", [
            'url' => $imageUrl,
            'message' => $content ?? '',
            'access_token' => $token,
        ])->throw()->json();

        $postId = $response['post_id'] ?? $response['id'];

        return [
            'id' => $postId,
            'permalink' => $this->fetchPermalink($token, $postId),
        ];
    }

    /** @return array{id: string, permalink: ?string} */
    private function publishMultipleImages(string $pageId, string $token, $media, ?string $content): array
    {
        $photoIds = [];

        foreach ($media as $item) {
            $response = Http::asForm()->post("https://graph.facebook.com/v22.0/{$pageId}/photos", [
                'url' => $item->url,
                'published' => 'false',
                'access_token' => $token,
            ])->throw()->json();

            $photoIds[] = $response['id'];
        }

        $params = [
            'message' => $content ?? '',
            'access_token' => $token,
        ];

        foreach ($photoIds as $i => $photoId) {
            $params["attached_media[{$i}]"] = json_encode(['media_fbid' => $photoId]);
        }

        $response = Http::asForm()->post("https://graph.facebook.com/v22.0/{$pageId}/feed", $params)->throw()->json();

        return [
            'id' => $response['id'],
            'permalink' => $this->fetchPermalink($token, $response['id']),
        ];
    }

    /**
     * Publish a video and resolve the id of the post that carries it.
     *
     * Facebook answers with a video id, which has no post insights. A video
     * still being processed may have no post id yet, so
     * `posts:repair-facebook-ids` fixes those later.
     *
     * @return array{id: string, permalink: ?string}
     */
    private function publishVideo(string $pageId, string $token, string $videoUrl, ?string $content): array
    {
        $response = Http::asForm()->timeout(self::VIDEO_TIMEOUT)->post("https://graph.facebook.com/v22.0/{$pageId}/videos", [
            'file_url' => $videoUrl,
            'description' => $content ?? '',
            'access_token' => $token,
        ])->throw()->json();

        $node = $this->fetchNode($token, $response['id'], 'post_id,permalink_url');
        $postId = $node['post_id'] ?? null;

        return [
            'id' => is_string($postId) ? $this->qualifyPostId($pageId, $postId) : $response['id'],
            'permalink' => $this->absolutePermalink($node['permalink_url'] ?? null),
        ];
    }

    /**
     * Publish a Story, which has no text.
     *
     * @param  Collection<int, \App\Models\Media>  $media
     * @return array{id: string, permalink: ?string}
     */
    private function publishStory(string $pageId, string $token, Collection $media): array
    {
        if ($media->count() !== 1) {
            throw new PostUnpublishableException('A Story takes one image or video. Attach a single file, then schedule the post again.');
        }

        $item = $media->first();

        $postId = $item->type === MediaType::Video
            ? $this->publishVideoStory($pageId, $token, $item->url)
            : $this->publishPhotoStory($pageId, $token, $item->url);

        return ['id' => $postId, 'permalink' => $this->fetchStoryPermalink($pageId, $token, $postId)];
    }

    private function publishPhotoStory(string $pageId, string $token, string $imageUrl): string
    {
        $photo = Http::asForm()->post("https://graph.facebook.com/v22.0/{$pageId}/photos", [
            'url' => $imageUrl,
            'published' => 'false',
            'access_token' => $token,
        ])->throw()->json();

        $response = Http::asForm()->post("https://graph.facebook.com/v22.0/{$pageId}/photo_stories", [
            'photo_id' => $photo['id'],
            'access_token' => $token,
        ])->throw()->json();

        return (string) $response['post_id'];
    }

    /**
     * Facebook fetches the video from our storage, and only publishes it once
     * it has the whole file.
     */
    private function publishVideoStory(string $pageId, string $token, string $videoUrl): string
    {
        $endpoint = "https://graph.facebook.com/v22.0/{$pageId}/video_stories";

        $upload = Http::asForm()->post($endpoint, [
            'upload_phase' => 'start',
            'access_token' => $token,
        ])->throw()->json();

        Http::withHeaders(['Authorization' => "OAuth {$token}", 'file_url' => $videoUrl])
            ->timeout(self::VIDEO_TIMEOUT)
            ->post($upload['upload_url'])
            ->throw();

        $this->waitUntilUploaded($token, $upload['video_id']);

        $response = Http::asForm()->post($endpoint, [
            'upload_phase' => 'finish',
            'video_id' => $upload['video_id'],
            'access_token' => $token,
        ])->throw()->json();

        return (string) $response['post_id'];
    }

    private function waitUntilUploaded(string $token, string $videoId): void
    {
        PollStatus::request(fn () => Http::get("https://graph.facebook.com/v22.0/{$videoId}", [
            'fields' => 'status',
            'access_token' => $token,
        ])->throw()->json('status') ?? [])
            ->onResolve(fn (array $status) => match (true) {
                in_array($status['video_status'] ?? null, ['error', 'expired'], true),
                ($status['uploading_phase']['status'] ?? null) === 'error',
                ($status['processing_phase']['status'] ?? null) === 'error' => 'failed',
                ($status['video_status'] ?? null) === 'ready',
                ($status['uploading_phase']['status'] ?? null) === 'complete' => 'success',
                default => null,
            })
            ->onFail(fn (array $status) => throw new RuntimeException(
                'Facebook could not process the video: '.($status['uploading_phase']['error']['message']
                    ?? $status['processing_phase']['error']['message']
                    ?? 'it gave no reason.')
            ))
            ->every(3)
            ->attempts(40)
            ->timeout(fn () => throw new RuntimeException('Facebook took too long to receive the video.'))
            ->start();
    }

    /**
     * A Story can't be read by its id, so find its link among the page's
     * Stories.
     */
    private function fetchStoryPermalink(string $pageId, string $token, string $postId): ?string
    {
        $stories = $this->fetchNode($token, "{$pageId}/stories", 'post_id,url')['data'] ?? [];
        $story = collect($stories)->first(fn ($story) => (string) ($story['post_id'] ?? '') === $postId);

        return $this->absolutePermalink($story['url'] ?? null);
    }

    /**
     * Facebook refuses to read a post by the bare half of its id, so always
     * include the page's.
     */
    private function qualifyPostId(string $pageId, string $postId): string
    {
        return str_contains($postId, '_') ? $postId : "{$pageId}_{$postId}";
    }

    private function fetchPermalink(string $token, string $postId): ?string
    {
        return $this->absolutePermalink($this->fetchNode($token, $postId, 'permalink_url')['permalink_url'] ?? null);
    }

    /**
     * Facebook returns a relative permalink for videos, which would otherwise
     * point to our own domain.
     */
    private function absolutePermalink(mixed $permalink): ?string
    {
        if (! is_string($permalink)) {
            return null;
        }

        return str_starts_with($permalink, '/') && ! str_starts_with($permalink, '//')
            ? 'https://www.facebook.com'.$permalink
            : $permalink;
    }

    /**
     * Read fields from a Graph node, or an empty array on failure, since the
     * post is already published.
     *
     * @return array<string, mixed>
     */
    private function fetchNode(string $token, string $id, string $fields): array
    {
        try {
            return Http::get("https://graph.facebook.com/v22.0/{$id}", [
                'fields' => $fields,
                'access_token' => $token,
            ])->throw()->json();
        } catch (\Throwable) {
            return [];
        }
    }
}
