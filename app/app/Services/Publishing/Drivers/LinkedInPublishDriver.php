<?php

namespace App\Services\Publishing\Drivers;

use App\Contracts\PublishDriver;
use App\Enums\MediaType;
use App\Enums\ReplyKind;
use App\Exceptions\PostUnpublishableException;
use App\Models\Account;
use App\Models\Media;
use App\Services\LinkPreview\LinkCardResolver;
use App\Services\LinkPreview\ThumbnailFetcher;
use App\Services\Publishing\Drivers\Concerns\DownloadsVideos;
use App\Support\PollStatus;
use App\Support\ReplyTarget;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use RuntimeException;
use Throwable;

class LinkedInPublishDriver implements PublishDriver
{
    use DownloadsVideos;

    private const DOWNLOAD_TIMEOUT = 120;

    private const DOCUMENT_UPLOAD_TIMEOUT = 180;

    public function __construct(
        private readonly LinkCardResolver $cards,
        private readonly ThumbnailFetcher $thumbnails,
    ) {}

    public function replyKind(): ?ReplyKind
    {
        return ReplyKind::Comment;
    }

    /**
     * Comment on the account's own published post. The post's URN is the
     * target.
     *
     * @param  array{content: string, media: \Illuminate\Support\Collection, topic_tag: ?string}  $payload
     * @return array{id: string, permalink: ?string}
     */
    public function publishReply(Account $account, array $payload, ReplyTarget $target): array
    {
        $session = json_decode($account->session, true);
        $token = $session['access_token'];
        $author = $account->sid;

        $response = $this->http($token)
            ->post('https://api.linkedin.com/rest/socialActions/'.urlencode($target->remoteId).'/comments', [
                'actor' => $author,
                'object' => $target->remoteId,
                'message' => [
                    'text' => $payload['content'] ?? '',
                ],
            ])
            ->throw();

        return [
            'id' => $response->header('x-restli-id') ?: $target->remoteId,
            'permalink' => null,
        ];
    }

    public function publish(Account $account, array $payload, ?string $replyToId = null): array
    {
        $session = json_decode($account->session, true);
        $token = $session['access_token'];
        $author = $account->sid;
        $content = $payload['content'] ?? '';

        /** @var Collection<int, Media> $media */
        $media = $payload['media'];

        if ($media->isEmpty()) {
            return $this->createPost($token, $author, $content, $this->articleContent($token, $author, $content));
        }

        $firstItem = $media->first();

        if ($media->count() === 1 && $firstItem->type === MediaType::Video) {
            $videoUrn = $this->uploadVideo($token, $author, $firstItem);

            return $this->createPost($token, $author, $content, [
                'media' => [
                    'id' => $videoUrn,
                    'title' => $firstItem->alt ?? 'Video',
                ],
            ]);
        }

        if ($media->count() === 1 && $firstItem->type === MediaType::Image) {
            $imageUrn = $this->uploadImage($token, $author, $firstItem);

            return $this->createPost($token, $author, $content, [
                'media' => [
                    'id' => $imageUrn,
                    'altText' => $firstItem->alt ?? '',
                ],
            ]);
        }

        if ($firstItem->type === MediaType::Document) {
            return $this->createPost($token, $author, $content, [
                'media' => [
                    'id' => $this->uploadDocument($token, $author, $firstItem),
                    'title' => $this->documentTitle($firstItem, $payload['metadata']['title'] ?? null),
                ],
            ]);
        }

        $images = $media
            ->filter(fn (Media $item) => $item->type === MediaType::Image)
            ->map(fn (Media $item) => [
                'id' => $this->uploadImage($token, $author, $item),
                'altText' => $item->alt ?? '',
            ])
            ->values()
            ->all();

        if (empty($images)) {
            throw new RuntimeException('LinkedIn multi-image posts require at least one image.');
        }

        return $this->createPost($token, $author, $content, [
            'multiImage' => [
                'images' => $images,
            ],
        ]);
    }

    /**
     * @param  array<string, mixed>|null  $contentBlock
     * @return array{id: string, permalink: ?string}
     */
    private function createPost(string $token, string $author, string $content, ?array $contentBlock = null): array
    {
        $body = array_filter([
            'author' => $author,
            'commentary' => $this->escapeCommentary($content),
            'visibility' => 'PUBLIC',
            'distribution' => [
                'feedDistribution' => 'MAIN_FEED',
                'targetEntities' => [],
                'thirdPartyDistributionChannels' => [],
            ],
            'lifecycleState' => 'PUBLISHED',
            'isReshareDisabledByAuthor' => false,
            'content' => $contentBlock,
        ], fn ($v) => $v !== null);

        $response = $this->http($token)
            ->post('https://api.linkedin.com/rest/posts', $body)
            ->throw();

        $postUrn = $response->header('x-restli-id');

        return [
            'id' => $postUrn,
            'permalink' => $postUrn ? "https://www.linkedin.com/feed/update/{$postUrn}/" : null,
        ];
    }

    /**
     * Build the link card for a post that is only text with a link.
     *
     * LinkedIn doesn't build one itself, unlike the other networks. Any failure
     * falls back to a simpler post, and attached media wins over a link.
     *
     * @return array{article: array<string, string>}|null
     */
    private function articleContent(string $token, string $author, string $content): ?array
    {
        $card = $this->cards->resolve($content);

        if ($card === null || $card['title'] === null) {
            return null;
        }

        return [
            'article' => array_filter([
                'source' => $card['url'],
                'title' => $card['title'],
                'description' => $card['description'],
                'thumbnail' => $this->uploadThumbnail($token, $author, $card['image']),
            ], fn (?string $value): bool => $value !== null && $value !== ''),
        ];
    }

    /**
     * Upload the card's image, under the same limits as any other image.
     */
    private function uploadThumbnail(string $token, string $owner, ?string $url): ?string
    {
        if ($url === null) {
            return null;
        }

        $image = $this->thumbnails->fetch($url, (int) config('media.publish.linkedin.max_bytes'));

        if ($image === null) {
            return null;
        }

        try {
            return $this->uploadImageBytes($token, $owner, $image['bytes'], $image['mime']);
        } catch (Throwable) {
            return null;
        }
    }

    /**
     * Escape the characters reserved by LinkedIn's "little text" format, which
     * would otherwise truncate the post.
     *
     * @see https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/little-text-format
     */
    private function escapeCommentary(string $text): string
    {
        return addcslashes($text, '\\()[]{}<>@#*~_|');
    }

    private function uploadImage(string $token, string $owner, Media $item): string
    {
        return $this->uploadImageBytes(
            $token,
            $owner,
            Http::get($item->url)->throw()->body(),
            $item->mime ?: 'application/octet-stream',
        );
    }

    private function uploadImageBytes(string $token, string $owner, string $bytes, string $mime): string
    {
        $init = $this->http($token)
            ->post('https://api.linkedin.com/rest/images?action=initializeUpload', [
                'initializeUploadRequest' => [
                    'owner' => $owner,
                ],
            ])
            ->throw()
            ->json();

        Http::withBody($bytes, $mime)
            ->put($init['value']['uploadUrl'])
            ->throw();

        return $init['value']['image'];
    }

    private function uploadVideo(string $token, string $owner, Media $item): string
    {
        $videoUrn = $this->withDownloadedFile(
            $item->url,
            self::DOWNLOAD_TIMEOUT,
            fn (string $file): string => $this->uploadVideoFile($token, $owner, $file),
        );

        $this->waitUntilReady(
            $token,
            'videos',
            $videoUrn,
            fn (string $status): RuntimeException => new RuntimeException("LinkedIn video {$videoUrn} failed: {$status}"),
        );

        return $videoUrn;
    }

    private function uploadVideoFile(string $token, string $owner, string $file): string
    {
        $init = $this->http($token)
            ->post('https://api.linkedin.com/rest/videos?action=initializeUpload', [
                'initializeUploadRequest' => [
                    'owner' => $owner,
                    'fileSizeBytes' => (int) filesize($file),
                    'uploadCaptions' => false,
                    'uploadThumbnail' => false,
                ],
            ])
            ->throw()
            ->json();

        $videoUrn = $init['value']['video'];
        $uploadToken = $init['value']['uploadToken'] ?? '';
        $instructions = $init['value']['uploadInstructions'] ?? [];

        $partIds = [];
        $handle = $this->openDownloadedFile($file);

        try {
            foreach ($instructions as $instruction) {
                $first = (int) $instruction['firstByte'];
                $last = (int) $instruction['lastByte'];
                $chunk = (string) stream_get_contents($handle, $last - $first + 1, $first);

                $response = Http::withBody($chunk, 'application/octet-stream')
                    ->put($instruction['uploadUrl'])
                    ->throw();

                $partIds[] = trim((string) $response->header('etag'), '"');
            }
        } finally {
            fclose($handle);
        }

        $this->http($token)
            ->post('https://api.linkedin.com/rest/videos?action=finalizeUpload', [
                'finalizeUploadRequest' => [
                    'video' => $videoUrn,
                    'uploadToken' => $uploadToken,
                    'uploadedPartIds' => $partIds,
                ],
            ])
            ->throw();

        return $videoUrn;
    }

    /**
     * Upload a PDF, which LinkedIn turns into a carousel of its pages.
     */
    private function uploadDocument(string $token, string $owner, Media $item): string
    {
        $documentUrn = $this->withDownloadedFile(
            $item->url,
            self::DOWNLOAD_TIMEOUT,
            fn (string $file): string => $this->uploadDocumentFile($token, $owner, $file),
        );

        $this->waitUntilReady(
            $token,
            'documents',
            $documentUrn,
            // The same file would fail again, so don't retry it.
            fn (): PostUnpublishableException => new PostUnpublishableException('LinkedIn could not process this PDF. Check that it opens without a password and has no more than 300 pages, then upload it again.'),
        );

        return $documentUrn;
    }

    private function uploadDocumentFile(string $token, string $owner, string $file): string
    {
        $init = $this->http($token)
            ->post('https://api.linkedin.com/rest/documents?action=initializeUpload', [
                'initializeUploadRequest' => [
                    'owner' => $owner,
                ],
            ])
            ->throw()
            ->json();

        Http::withToken($token)
            ->timeout(self::DOCUMENT_UPLOAD_TIMEOUT)
            ->withBody($this->openDownloadedFile($file), 'application/pdf')
            ->put($init['value']['uploadUrl'])
            ->throw();

        return $init['value']['document'];
    }

    /**
     * Get the title that LinkedIn shows on the document, which it has no
     * default for.
     */
    private function documentTitle(Media $item, ?string $title): string
    {
        return $title ?: Str::limit(preg_replace('/\.pdf$/i', '', (string) $item->name), 100, '') ?: 'Document';
    }

    /**
     * @param  'videos'|'documents'  $resource
     * @param  callable(string): RuntimeException  $failure  Gets the exception of a failure from its status.
     */
    private function waitUntilReady(string $token, string $resource, string $urn, callable $failure): void
    {
        PollStatus::request(fn () => $this->http($token)
            ->get("https://api.linkedin.com/rest/{$resource}/".urlencode($urn))
            ->throw()
            ->json())
            ->onResolve(fn (array $r) => match ($r['status'] ?? null) {
                'AVAILABLE' => 'success',
                'PROCESSING_FAILED' => 'failed',
                default => null,
            })
            ->onFail(fn (array $r) => throw $failure($r['status'] ?? 'unknown'))
            ->every(5)
            ->attempts(54)
            ->timeout(fn () => throw new RuntimeException(
                "LinkedIn timed out processing {$urn}"
            ))
            ->start();
    }

    private function http(string $token): \Illuminate\Http\Client\PendingRequest
    {
        return Http::withToken($token)
            ->withHeaders([
                'LinkedIn-Version' => config('services.linkedin.api_version'),
                'X-Restli-Protocol-Version' => '2.0.0',
            ]);
    }
}
