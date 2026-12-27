<?php

namespace App\Services\Publishing\Drivers;

use App\Contracts\PublishDriver;
use App\Enums\MediaType;
use App\Enums\ReplyKind;
use App\Exceptions\PostUnpublishableException;
use App\Models\Account;
use App\Models\Media;
use App\Rules\BlueskyMedia;
use App\Services\Bluesky\AccountServer;
use App\Services\Bluesky\RichText;
use App\Services\Bluesky\VideoUploader;
use App\Services\LinkPreview\LinkCardResolver;
use App\Services\LinkPreview\ThumbnailFetcher;
use App\Services\Publishing\Drivers\Concerns\DownloadsVideos;
use App\Support\GraphemeCounter;
use App\Support\ReplyTarget;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Http;

class BlueskyPublishDriver implements PublishDriver
{
    use DownloadsVideos;

    private const CHARACTER_LIMIT = 300;

    /**
     * Bluesky also limits the bytes, which only a text full of complex emoji
     * reaches first.
     */
    private const BYTE_LIMIT = 3000;

    /**
     * The older way to attach images stops at four, but every client shows it.
     */
    private const MAX_CLASSIC_IMAGES = 4;

    private const THUMBNAIL_MAX_BYTES = 1_000_000;

    private const DOWNLOAD_TIMEOUT = 120;

    public function __construct(
        private readonly RichText $richText,
        private readonly VideoUploader $videos,
        private readonly LinkCardResolver $cards,
        private readonly ThumbnailFetcher $thumbnails,
    ) {}

    public function replyKind(): ?ReplyKind
    {
        return ReplyKind::Thread;
    }

    /**
     * A reply is a normal post that names the one above it.
     *
     * @param  array{content: string, media: Collection, topic_tag: ?string}  $payload
     * @return array{id: string, permalink: ?string}
     */
    public function publishReply(Account $account, array $payload, ReplyTarget $target): array
    {
        return $this->publish($account, $payload, $target->remoteId);
    }

    public function publish(Account $account, array $payload, ?string $replyToId = null): array
    {
        $text = $payload['content'] ?? '';

        /** @var Collection<int, Media> $media */
        $media = $payload['media'];

        $this->assertPublishable($text, $media);

        $server = AccountServer::for($account);

        $post = $server->createPost([
            'text' => $text,
            ...array_filter([
                'facets' => $this->richText->facets($text),
                'reply' => $replyToId === null ? null : $this->reply($server, $replyToId),
                'embed' => $media->isEmpty() ? $this->linkCard($server, $text) : $this->media($server, $media),
            ]),
            'createdAt' => now()->toIso8601ZuluString('millisecond'),
        ]);

        /**
         * The account's id instead of its username, so that the link survives a
         * new username.
         */
        return [
            'id' => $post['uri'],
            'permalink' => "https://bsky.app/profile/{$account->sid}/post/".basename($post['uri']),
        ];
    }

    /**
     * Saving refuses these too, but the limits can change after scheduling.
     *
     * @param  Collection<int, Media>  $media
     */
    private function assertPublishable(string $text, Collection $media): void
    {
        $length = GraphemeCounter::count($text);

        if ($length > self::CHARACTER_LIMIT) {
            throw new PostUnpublishableException("This post has {$length} characters, over Bluesky's limit of ".self::CHARACTER_LIMIT.'. Shorten it before retrying.');
        }

        if (strlen($text) > self::BYTE_LIMIT) {
            throw new PostUnpublishableException('This post has more emoji or special characters than Bluesky can store. Shorten it before retrying.');
        }

        $problem = BlueskyMedia::problem($media->map(fn (Media $item): string => $item->type->value)->all());

        if ($problem !== null) {
            throw new PostUnpublishableException($problem);
        }
    }

    /**
     * Name the post above and the one that started the thread.
     *
     * @return array{root: array{uri: string, cid: string}, parent: array{uri: string, cid: string}}
     */
    private function reply(AccountServer $server, string $parentId): array
    {
        $parent = $server->findPost($parentId)
            ?? throw new PostUnpublishableException('The Bluesky post that this one replies to was deleted.');

        $reference = ['uri' => $parent['uri'], 'cid' => $parent['cid']];

        return [
            'root' => $parent['value']['reply']['root'] ?? $reference,
            'parent' => $reference,
        ];
    }

    /**
     * @param  Collection<int, Media>  $media
     * @return array<string, mixed>
     */
    private function media(AccountServer $server, Collection $media): array
    {
        $first = $media->first();

        if ($first->type === MediaType::Video) {
            return $this->video($server, $first);
        }

        $images = $media->map(fn (Media $item): array => $this->image($server, $item))->values()->all();

        if (count($images) <= self::MAX_CLASSIC_IMAGES) {
            return ['$type' => 'app.bsky.embed.images', 'images' => $images];
        }

        return [
            '$type' => 'app.bsky.embed.gallery',
            'items' => array_map(fn (array $image): array => ['$type' => 'app.bsky.embed.gallery#image', ...$image], $images),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function image(AccountServer $server, Media $item): array
    {
        return [
            'image' => $server->uploadBlob(Http::get($item->url)->throw()->body(), $item->mime ?: 'image/jpeg'),
            'alt' => $item->alt ?? '',
            ...$this->aspectRatio($item),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function video(AccountServer $server, Media $item): array
    {
        $video = $this->withDownloadedFile(
            $item->url,
            self::DOWNLOAD_TIMEOUT,
            fn (string $file): array => $this->videos->upload($server, $item, $file),
        );

        return array_filter([
            '$type' => 'app.bsky.embed.video',
            'video' => $video,
            'alt' => $item->alt,
            ...$this->aspectRatio($item),
        ]);
    }

    /**
     * Reserves the right space while the file loads.
     *
     * @return array{aspectRatio?: array{width: int, height: int}}
     */
    private function aspectRatio(Media $item): array
    {
        return $item->width > 0 && $item->height > 0
            ? ['aspectRatio' => ['width' => $item->width, 'height' => $item->height]]
            : [];
    }

    /**
     * Build the link card for a post that is only text with a link, which
     * Bluesky leaves to the app that posts.
     *
     * Any failure falls back to a simpler post.
     *
     * @return array<string, mixed>|null
     */
    private function linkCard(AccountServer $server, string $text): ?array
    {
        $card = $this->cards->resolve($text);

        if ($card === null || $card['title'] === null) {
            return null;
        }

        return [
            '$type' => 'app.bsky.embed.external',
            'external' => array_filter([
                'uri' => $card['url'],
                'title' => $card['title'],
                'description' => $card['description'] ?? '',
                'thumb' => $this->thumbnail($server, $card['image']),
            ], fn (mixed $value): bool => $value !== null),
        ];
    }

    /**
     * @return array<string, mixed>|null
     */
    private function thumbnail(AccountServer $server, ?string $url): ?array
    {
        $image = $url === null ? null : $this->thumbnails->fetch($url, self::THUMBNAIL_MAX_BYTES);

        return $image === null
            ? null
            : rescue(fn (): array => $server->uploadBlob($image['bytes'], $image['mime']), report: false);
    }
}
