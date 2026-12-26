<?php

use App\Enums\MediaType;
use App\Models\Account;
use App\Models\Media;
use App\Models\Post;
use App\Services\Publishing\Drivers\PinterestPublishDriver;
use Illuminate\Support\Facades\Http;

beforeEach(function () {
    config(['filesystems.disks.s3.url' => 'https://s3.test']);
    $this->account = Account::factory()->pinterest()->create();
    $this->driver = new PinterestPublishDriver;
});

it('throws when publishing without media', function () {
    $this->driver->publish($this->account, [
        'content' => 'Text only',
        'media' => collect(),
        'metadata' => ['board_id' => 'board-1'],
    ]);
})->throws(RuntimeException::class, 'Pinterest requires at least one image or video.');

it('throws when publishing without board_id', function () {
    $post = Post::factory()->create(['account_id' => $this->account->id]);
    $media = Media::factory()->create(['post_id' => $post->id, 'type' => MediaType::Image]);

    $this->driver->publish($this->account, [
        'content' => 'No board',
        'media' => collect([$media]),
        'metadata' => [],
    ]);
})->throws(RuntimeException::class, 'Pinterest requires a board_id.');

it('publishes an image pin', function () {
    Http::fake([
        'api.pinterest.com/v5/pins' => Http::response([
            'id' => 'pin-123',
        ]),
    ]);

    $post = Post::factory()->create(['account_id' => $this->account->id]);
    $media = Media::factory()->create(['post_id' => $post->id, 'type' => MediaType::Image]);

    $result = $this->driver->publish($this->account, [
        'content' => 'My pin',
        'media' => collect([$media]),
        'metadata' => ['board_id' => 'board-1'],
    ]);

    expect($result['id'])->toBe('pin-123')
        ->and($result['permalink'])->toBe('https://www.pinterest.com/pin/pin-123/');

    Http::assertSent(fn ($request) => str_contains($request->url(), '/v5/pins')
        && $request->data()['board_id'] === 'board-1'
        && $request->data()['media_source']['source_type'] === 'image_url'
        && $request->data()['description'] === 'My pin'
    );
});

it('throws when publishing video without cover image', function () {
    $post = Post::factory()->create(['account_id' => $this->account->id]);
    $media = Media::factory()->video()->create(['post_id' => $post->id]);

    Http::fake([
        'api.pinterest.com/v5/media' => Http::response([
            'media_id' => 'media-456',
            'upload_url' => 'https://pinterest-media-upload.s3.amazonaws.com/upload',
            'upload_parameters' => [],
        ]),
        'pinterest-media-upload.s3.amazonaws.com/upload' => Http::response('', 204),
        'api.pinterest.com/v5/media/media-456' => Http::response(['status' => 'succeeded']),
        $media->url => Http::response('fake-video-bytes'),
    ]);

    $this->driver->publish($this->account, [
        'content' => 'No cover',
        'media' => collect([$media]),
        'metadata' => ['board_id' => 'board-1'],
    ]);
})->throws(RuntimeException::class, 'Pinterest video pins require a cover image.');

it('uses image from media collection as video cover', function () {
    $post = Post::factory()->create(['account_id' => $this->account->id]);
    $video = Media::factory()->video()->create(['post_id' => $post->id]);
    $image = Media::factory()->create(['post_id' => $post->id, 'type' => MediaType::Image]);

    Http::fake([
        'api.pinterest.com/v5/media' => Http::response([
            'media_id' => 'media-456',
            'upload_url' => 'https://pinterest-media-upload.s3.amazonaws.com/upload',
            'upload_parameters' => [],
        ]),
        'pinterest-media-upload.s3.amazonaws.com/upload' => Http::response('', 204),
        'api.pinterest.com/v5/media/media-456' => Http::response(['status' => 'succeeded']),
        'api.pinterest.com/v5/pins' => Http::response(['id' => 'pin-cover']),
        $video->url => Http::response('fake-video-bytes'),
    ]);

    $result = $this->driver->publish($this->account, [
        'content' => 'Video with cover',
        'media' => collect([$video, $image]),
        'metadata' => ['board_id' => 'board-1'],
    ]);

    expect($result['id'])->toBe('pin-cover');

    Http::assertSent(fn ($request) => str_contains($request->url(), '/v5/pins')
        && ($request->data()['media_source']['cover_image_url'] ?? null) === $image->url
    );
});

it('publishes a video pin', function () {
    $post = Post::factory()->create(['account_id' => $this->account->id]);
    $media = Media::factory()->video()->create(['post_id' => $post->id]);

    Http::fake([
        'api.pinterest.com/v5/media' => Http::response([
            'media_id' => 'media-456',
            'upload_url' => 'https://pinterest-media-upload.s3.amazonaws.com/upload',
            'upload_parameters' => ['x-amz-credential' => 'test'],
        ]),
        'pinterest-media-upload.s3.amazonaws.com/upload' => Http::response('', 204),
        'api.pinterest.com/v5/media/media-456' => Http::response(['status' => 'succeeded']),
        'api.pinterest.com/v5/pins' => Http::response([
            'id' => 'pin-789',
        ]),
        $media->url => Http::response('fake-video-bytes'),
    ]);

    $result = $this->driver->publish($this->account, [
        'content' => 'My video pin',
        'media' => collect([$media]),
        'metadata' => ['board_id' => 'board-2', 'cover_image_url' => 'https://example.com/cover.jpg'],
    ]);

    expect($result['id'])->toBe('pin-789')
        ->and($result['permalink'])->toBe('https://www.pinterest.com/pin/pin-789/');

    Http::assertSent(fn ($request) => str_contains($request->url(), '/v5/pins')
        && ($request->data()['media_source']['source_type'] ?? null) === 'video_id'
        && ($request->data()['media_source']['media_id'] ?? null) === 'media-456'
        && ($request->data()['media_source']['cover_image_url'] ?? null) === 'https://example.com/cover.jpg'
    );
});

it('includes title and link from metadata', function () {
    Http::fake([
        'api.pinterest.com/v5/pins' => Http::response([
            'id' => 'pin-meta',
        ]),
    ]);

    $post = Post::factory()->create(['account_id' => $this->account->id]);
    $media = Media::factory()->create(['post_id' => $post->id, 'type' => MediaType::Image]);

    $this->driver->publish($this->account, [
        'content' => 'Check this out',
        'media' => collect([$media]),
        'metadata' => [
            'board_id' => 'board-1',
            'title' => 'My Pin Title',
            'link' => 'https://example.com',
        ],
    ]);

    Http::assertSent(fn ($request) => str_contains($request->url(), '/v5/pins')
        && $request->data()['title'] === 'My Pin Title'
        && $request->data()['link'] === 'https://example.com'
    );
});

it('uploads the video from disk with time for a large file, and clears it up', function () {
    $downloads = watchDownloadedFiles();

    $post = Post::factory()->create(['account_id' => $this->account->id]);
    $media = Media::factory()->video()->create(['post_id' => $post->id]);
    $upload = null;

    Http::fake(function ($request, $options) use ($media, &$upload) {
        if ($request->url() === 'https://uploads.example.com/upload') {
            $upload = ['body' => $request->body(), 'timeout' => $options['timeout']];

            return Http::response('', 204);
        }

        return match ($request->url()) {
            $media->url => Http::response('fake-video-bytes'),
            'https://api.pinterest.com/v5/media' => Http::response([
                'media_id' => 'media-456',
                'upload_url' => 'https://uploads.example.com/upload',
                'upload_parameters' => ['key' => 'some-key'],
            ]),
            'https://api.pinterest.com/v5/media/media-456' => Http::response(['status' => 'succeeded']),
            default => Http::response(['id' => 'pin-1']),
        };
    });

    $this->driver->publish($this->account, [
        'content' => 'Pin',
        'media' => collect([$media]),
        'metadata' => ['board_id' => 'board-1', 'cover_image_url' => 'https://example.com/cover.jpg'],
    ]);

    expect($upload['body'])->toContain('fake-video-bytes', 'some-key')
        ->and($upload['timeout'])->toBeGreaterThan(30)
        ->and($downloads)->toHaveCount(1)
        ->and(file_exists($downloads[0]))->toBeFalse();
});
