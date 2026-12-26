<?php

namespace App\Actions;

use App\Enums\PostCreatedWith;
use App\Enums\PostStatus;
use App\Models\Account;
use App\Models\Media;
use App\Models\Post;
use App\Support\BulkJsonUpdate;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ImportPost
{
    /**
     * Create or refresh an imported post and its media.
     *
     * Posts are matched on the platform's id, so the daily import also
     * refreshes the media URLs.
     *
     * @param  array<string, mixed>  $post
     */
    public function __invoke(Account $account, array $post, bool $download = false): Post
    {
        return DB::transaction(function () use ($account, $post, $download) {
            $model = Post::query()
                ->where('account_id', $account->id)
                ->where('metadata->platform_id', $post['platform_id'])
                ->first();

            $model = $this->store($account, $post, $download, $model);

            $this->saveRefreshedMedia(collect([$model]));

            return $model;
        });
    }

    /**
     * Import many posts without looking up each one.
     *
     * Each post has its own transaction, so a large account doesn't hold locks
     * for long.
     *
     * @param  array<int, array<string, mixed>>  $posts
     * @return Collection<int, Post>
     */
    public function importMany(Account $account, array $posts, bool $download = false): Collection
    {
        if ($posts === []) {
            return collect();
        }

        $platformIds = collect($posts)
            ->pluck('platform_id')
            ->unique()
            ->values()
            ->all();

        $existing = Post::query()
            ->where('account_id', $account->id)
            ->whereIn('metadata->platform_id', $platformIds)
            ->with('media')
            ->get()
            ->keyBy(fn (Post $post): string => (string) $post->metadata['platform_id']);

        $models = collect($posts)->map(function (array $post) use ($account, $download, $existing): Post {
            $platformId = (string) $post['platform_id'];

            $model = DB::transaction(fn (): Post => $this->store(
                $account,
                $post,
                $download,
                $existing->get($platformId),
            ));

            // The response may repeat a post, which must reuse the row created
            // for the first one.
            $existing->put($platformId, $model);

            return $model;
        });

        $this->saveRefreshedMedia($models);

        return $models;
    }

    /**
     * @param  array<string, mixed>  $post
     */
    private function store(Account $account, array $post, bool $download, ?Post $model): Post
    {
        if ($model) {
            $model->update([
                'content' => $post['text'],
                'metadata' => array_merge($model->metadata ?? [], [
                    'permalink' => $post['permalink'],
                ]),
            ]);
        } else {
            $model = Post::create([
                'content' => $post['text'],
                'created_with' => PostCreatedWith::Import,
                'status' => PostStatus::Published,
                'order' => 0,
                'published_at' => $post['published_at'],
                'cluster_id' => (string) Str::ulid(),
                'metadata' => [
                    'platform_id' => $post['platform_id'],
                    'permalink' => $post['permalink'],
                    'imported_at' => now()->toIso8601String(),
                ],
                'user_id' => $account->space->user_id,
                'account_id' => $account->id,
            ]);

            // A new model has no media yet, so skip the query.
            $model->setRelation('media', $model->newCollection());
        }

        foreach ($post['media'] as $order => $entry) {
            $this->syncMedia($model, $entry, $order, $download);
        }

        return $model;
    }

    /**
     * Write every refreshed media URL in one query.
     *
     * Platform URLs change on every fetch, so nearly every row needs an update.
     *
     * @param  Collection<int, Post>  $posts
     */
    private function saveRefreshedMedia(Collection $posts): void
    {
        $dirty = $posts
            // Not loaded means the post had no media in the payload.
            ->filter(fn (Post $post): bool => $post->relationLoaded('media'))
            ->flatMap(fn (Post $post) => $post->media)
            ->filter(fn (Media $media): bool => $media->exists && $media->isDirty('metadata'))
            // A repeated post holds the same model, and each row is written
            // once.
            ->keyBy('id');

        $now = now();

        BulkJsonUpdate::run('media', 'metadata', $dirty
            ->map(fn (Media $media): string => $media->getAttributes()['metadata'])
            ->all(), $now);

        $dirty->each(function (Media $media) use ($now): void {
            $media->updated_at = $now;
            $media->syncOriginal();
        });
    }

    /**
     * @param  array<string, mixed>  $entry
     */
    private function syncMedia(Post $post, array $entry, int $order, bool $download): void
    {
        $post->loadMissing('media');

        $existing = $post->media->first(
            fn (Media $media) => ($media->metadata['source_id'] ?? null) === $entry['source_id']
        );

        if ($existing) {
            // Saved in bulk by saveRefreshedMedia().
            $existing->metadata = array_merge($existing->metadata ?? [], [
                'source_url' => $entry['source_url'],
            ]);

            return;
        }

        $attributes = [
            'type' => $entry['type'],
            'mime' => $entry['mime'],
            'order' => $order,
            'disk' => config('filesystems.media'),
            'user_id' => $post->user_id,
            'metadata' => [
                'source_id' => $entry['source_id'],
                'source_url' => $entry['source_url'],
            ],
        ];

        $media = $post->media()->create($download
            ? array_merge($attributes, $this->download($entry['source_url']))
            : $attributes);

        $post->setRelation(
            'media',
            $post->media->push($media)->sortBy('order')->values(),
        );
    }

    /**
     * Download the file to storage as it is, and return its attributes.
     *
     * @return array<string, mixed>
     */
    private function download(string $url): array
    {
        $response = Http::get($url)->throw();
        $body = $response->body();
        $mime = $response->header('Content-Type') ?: null;

        $path = 'imports/'.Str::ulid().$this->extension($url, $mime);
        Storage::disk(config('filesystems.media'))->put($path, $body);

        $dimensions = @getimagesizefromstring($body) ?: [];

        return [
            'path' => $path,
            'mime' => $mime,
            'size' => strlen($body),
            'width' => $dimensions[0] ?? null,
            'height' => $dimensions[1] ?? null,
        ];
    }

    private function extension(string $url, ?string $mime): string
    {
        $extension = pathinfo(parse_url($url, PHP_URL_PATH) ?? '', PATHINFO_EXTENSION);

        if ($extension) {
            return '.'.$extension;
        }

        return match ($mime) {
            'image/jpeg' => '.jpg',
            'image/png' => '.png',
            'image/webp' => '.webp',
            'video/mp4' => '.mp4',
            default => '',
        };
    }
}
