<?php

namespace App\Services\Media;

use App\Enums\MediaType;
use App\Models\Media;
use App\Models\Post;
use App\Models\Space;
use App\Models\User;
use App\Support\Story;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class MediaResolver
{
    public function __construct(
        private MediaMeasurer $measurer,
        private MediaLimits $limits,
    ) {}

    /**
     * Move a signed upload into a space's media library.
     *
     * Size and dimensions are not checked here, because MediaLimits decides
     * what can be attached to a post.
     *
     * @param  array{url: string, type?: string, mime?: string, name?: string}  $item
     */
    public function ingest(array $item, User $user, Space $space): Media
    {
        return $this->resolveOne($item, $user, $space);
    }

    /**
     * Resolve the media of several post items, so each unique URL becomes one
     * row.
     *
     * Pass the post when editing one, so its own media can be kept whoever
     * uploaded it.
     *
     * @param  array<int, array{social?: string|null, metadata?: array<string, mixed>|null, main?: array{media?: array<int, array{url: string, type?: string, name?: string}>}, children?: array<int, array{media?: array<int, array{url: string, type?: string, name?: string}>}>}>  $items
     * @return array<int, array{main: array<int, Media>, children: array<int, array<int, Media>>}>
     */
    public function resolveItems(array $items, User $user, ?Space $space = null, ?Post $post = null): array
    {
        $byUrl = [];

        $resolveList = function (array $mediaItems) use (&$byUrl, $user, $space, $post): array {
            $out = [];
            foreach ($mediaItems as $mediaItem) {
                $url = $mediaItem['url'] ?? '';
                if (! isset($byUrl[$url])) {
                    $byUrl[$url] = $this->resolveOne($mediaItem, $user, $space, $post);
                }
                $out[] = $byUrl[$url];
            }

            return $out;
        };

        $resolved = [];

        /**
         * The media, network and carousel combinations already checked, so each is
         * only judged once.
         *
         * @var array<string, true>
         */
        $asserted = [];

        /** @var array<int, array{social: string|null, media: array<int, Media>, in_carousel: bool}> */
        $pending = [];

        foreach ($items as $index => $item) {
            $resolved[$index] = [
                'main' => $resolveList($item['main']['media'] ?? []),
                'children' => array_map(
                    fn (array $child) => $resolveList($child['media'] ?? []),
                    $item['children'] ?? [],
                ),
            ];

            $social = Story::limitsKey($item['social'] ?? null, $item['metadata'] ?? null);

            foreach ([$resolved[$index]['main'], ...array_values($resolved[$index]['children'])] as $list) {
                $inCarousel = count($list) > 1;
                $unjudged = [];

                foreach ($list as $media) {
                    $pair = $social.'|'.$media->id.'|'.($inCarousel ? 'carousel' : 'single');

                    if (isset($asserted[$pair])) {
                        continue;
                    }

                    $asserted[$pair] = true;
                    $unjudged[] = $media;
                }

                $pending[] = ['social' => $social, 'media' => $unjudged, 'in_carousel' => $inCarousel];
            }
        }

        /**
         * Check the limits only once every item is resolved, so a refusal never
         * leaves a later upload without a row in the library.
         */
        foreach ($pending as $batch) {
            $this->limits->assert($batch['media'], $batch['social'], $batch['in_carousel']);
        }

        return $resolved;
    }

    private function resolveOne(array $item, User $user, ?Space $space = null, ?Post $post = null): Media
    {
        $url = $item['url'] ?? null;

        if (! is_string($url) || $url === '') {
            throw ValidationException::withMessages(['media' => 'Media URL is required.']);
        }

        $path = $this->extractPath($url);

        if (str_starts_with($path, 'media/')) {
            return $this->resolveExisting($path, $user, $space, $post);
        }

        if (UploadKey::belongsTo($path, $user->id)) {
            return $this->ingestUpload($path, $item, $user, $space);
        }

        throw ValidationException::withMessages(['media' => 'Media URL does not belong to the current user.']);
    }

    private function resolveExisting(string $path, User $user, ?Space $space = null, ?Post $post = null): Media
    {
        $media = Media::query()
            ->where('path', $path)
            ->where(function ($query) use ($user, $space, $post) {
                $query->where('user_id', $user->id);

                if ($space !== null) {
                    $query->orWhere(function ($libraryQuery) use ($space) {
                        $libraryQuery->whereNull('post_id')->where('space_id', $space->id);
                    });
                }

                if ($post !== null) {
                    $query->orWhereIn('post_id', [$post->id, ...$post->children()->pluck('id')]);
                }
            })
            ->first();

        if ($media === null) {
            throw ValidationException::withMessages(['media' => 'Media URL does not belong to the current user.']);
        }

        /**
         * Older images were stored without being measured, and would be refused
         * as unreadable.
         */
        if ($media->type === MediaType::Image && ($media->width ?? 0) <= 0) {
            $this->measurer->measure($media);
        }

        return $media;
    }

    private function ingestUpload(string $sourcePath, array $item, User $user, ?Space $space = null): Media
    {
        $disk = Storage::disk(config('filesystems.media'));

        if (! $disk->exists($sourcePath)) {
            throw ValidationException::withMessages(['media' => 'Uploaded file was not found.']);
        }

        $size = (int) $disk->size($sourcePath);
        $mime = (string) ($disk->mimeType($sourcePath) ?: ($item['mime'] ?? ''));

        /**
         * The size given when signing was only declared by the client, so check
         * the real one.
         */
        $violation = $this->limits->uploadViolation($size, $mime);

        if ($violation !== null) {
            $disk->delete($sourcePath);

            throw ValidationException::withMessages(['media' => $violation]);
        }

        $type = str_starts_with($mime, 'video/') ? MediaType::Video : MediaType::Image;
        $probed = $this->measurer->probe(config('filesystems.media'), $sourcePath, $type);

        /**
         * The file is stored even if it can't be published, so the user can
         * find and delete it in the library.
         */
        $destinationPath = 'media/'.substr($sourcePath, strlen('uploads/'.$user->id.'/'));

        $disk->move($sourcePath, $destinationPath);

        $name = $item['name'] ?? null;
        $duration = $probed['duration'] ?? null;

        return Media::create([
            'type' => $type,
            'path' => $destinationPath,
            'name' => is_string($name) && $name !== '' ? $name : null,
            'mime' => $mime,
            'width' => $probed['width'] ?? 0,
            'height' => $probed['height'] ?? 0,
            'size' => $size,
            'disk' => config('filesystems.media'),
            'user_id' => $user->id,
            'space_id' => $space?->id,
            'metadata' => $duration !== null ? ['duration' => $duration] : null,
        ]);
    }

    private function extractPath(string $url): string
    {
        $base = rtrim((string) Storage::disk(config('filesystems.media'))->url(''), '/');

        if ($base === '' || ! str_starts_with($url, $base.'/')) {
            throw ValidationException::withMessages(['media' => 'Media URL does not belong to this storage bucket.']);
        }

        return substr($url, strlen($base) + 1);
    }
}
