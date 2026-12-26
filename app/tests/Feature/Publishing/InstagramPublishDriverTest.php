<?php

use App\Enums\MediaType;
use App\Exceptions\PostUnpublishableException;
use App\Models\Account;
use App\Models\Media;
use App\Models\Post;
use App\Services\Publishing\Drivers\InstagramPublishDriver;
use Carbon\CarbonInterval;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Sleep;

beforeEach(function () {
    $this->account = Account::factory()->instagram()->create();
    $this->driver = new InstagramPublishDriver;
});

it('throws when no media provided', function () {
    $this->driver->publish($this->account, [
        'content' => 'Hello Instagram!',
        'media' => collect(),
    ]);
})->throws(RuntimeException::class, 'Instagram requires at least one photo or video.');

it('publishes a single image post', function () {
    Http::fake([
        'graph.instagram.com/v22.0/*/media' => Http::response(['id' => 'container-img']),
        'graph.instagram.com/v22.0/container-img*' => Http::response(['status_code' => 'FINISHED']),
        'graph.instagram.com/v22.0/*/media_publish' => Http::response(['id' => 'published-img']),
        'graph.instagram.com/v22.0/published-img*' => Http::response(['permalink' => 'https://instagram.com/p/img']),
    ]);

    $post = Post::factory()->create(['account_id' => $this->account->id]);
    $media = Media::factory()->create(['post_id' => $post->id, 'type' => MediaType::Image]);

    $result = $this->driver->publish($this->account, [
        'content' => 'Image post',
        'media' => collect([$media]),
    ]);

    expect($result['id'])->toBe('published-img')
        ->and($result['permalink'])->toBe('https://instagram.com/p/img');

    Http::assertSent(fn ($request) => str_contains($request->url(), '/media')
        && ! str_contains($request->url(), '/media_publish')
        && ($request->data()['media_type'] ?? null) === 'IMAGE'
        && ($request->data()['caption'] ?? null) === 'Image post'
    );
});

it('publishes a single video as reel', function () {
    Http::fake([
        'graph.instagram.com/v22.0/*/media' => Http::response(['id' => 'container-vid']),
        'graph.instagram.com/v22.0/container-vid*' => Http::response(['status_code' => 'FINISHED']),
        'graph.instagram.com/v22.0/*/media_publish' => Http::response(['id' => 'published-vid']),
        'graph.instagram.com/v22.0/published-vid*' => Http::response(['permalink' => 'https://instagram.com/reel/vid']),
    ]);

    $post = Post::factory()->create(['account_id' => $this->account->id]);
    $media = Media::factory()->video()->create(['post_id' => $post->id]);

    $result = $this->driver->publish($this->account, [
        'content' => 'Video post',
        'media' => collect([$media]),
    ]);

    expect($result['id'])->toBe('published-vid');

    Http::assertSent(fn ($request) => str_contains($request->url(), '/media')
        && ! str_contains($request->url(), '/media_publish')
        && ($request->data()['media_type'] ?? null) === 'REELS'
    );
});

it('publishes a story without its text', function (bool $video) {
    Http::fake([
        'graph.instagram.com/v22.0/*/media' => Http::response(['id' => 'container-story']),
        'graph.instagram.com/v22.0/container-story*' => Http::response(['status_code' => 'FINISHED']),
        'graph.instagram.com/v22.0/*/media_publish' => Http::response(['id' => 'published-story']),
        'graph.instagram.com/v22.0/published-story*' => Http::response(['permalink' => 'https://instagram.com/stories/1']),
    ]);

    $post = Post::factory()->create(['account_id' => $this->account->id]);
    $media = Media::factory()->create(['post_id' => $post->id, 'type' => $video ? MediaType::Video : MediaType::Image]);

    $result = $this->driver->publish($this->account, [
        'content' => 'Only kept in Zilfu',
        'media' => collect([$media]),
        'metadata' => ['post_type' => 'story'],
    ]);

    expect($result)->toBe(['id' => 'published-story', 'permalink' => 'https://instagram.com/stories/1']);

    Http::assertSent(fn ($request) => str_ends_with($request->url(), '/media')
        && $request->data()['media_type'] === 'STORIES'
        && $request->data()[$video ? 'video_url' : 'image_url'] === $media->url
        && ! array_key_exists('caption', $request->data())
    );
})->with(['image' => false, 'video' => true]);

it('refuses a story with several files', function () {
    Http::fake();

    $post = Post::factory()->create(['account_id' => $this->account->id]);

    expect(fn () => $this->driver->publish($this->account, [
        'content' => '',
        'media' => Media::factory()->count(2)->create(['post_id' => $post->id]),
        'metadata' => ['post_type' => 'story'],
    ]))->toThrow(PostUnpublishableException::class);

    Http::assertNothingSent();
});

it('publishes a carousel post with multiple media', function () {
    Http::fake([
        'graph.instagram.com/v22.0/*/media' => Http::sequence()
            ->push(['id' => 'item-1'])
            ->push(['id' => 'item-2'])
            ->push(['id' => 'carousel-container']),
        'graph.instagram.com/v22.0/item-1*' => Http::response(['status_code' => 'FINISHED']),
        'graph.instagram.com/v22.0/item-2*' => Http::response(['status_code' => 'FINISHED']),
        'graph.instagram.com/v22.0/carousel-container*' => Http::response(['status_code' => 'FINISHED']),
        'graph.instagram.com/v22.0/*/media_publish' => Http::response(['id' => 'published-carousel']),
        'graph.instagram.com/v22.0/published-carousel*' => Http::response(['permalink' => 'https://instagram.com/p/carousel']),
    ]);

    $post = Post::factory()->create(['account_id' => $this->account->id]);
    $media1 = Media::factory()->create(['post_id' => $post->id, 'order' => 0]);
    $media2 = Media::factory()->create(['post_id' => $post->id, 'order' => 1]);

    $result = $this->driver->publish($this->account, [
        'content' => 'Carousel post',
        'media' => collect([$media1, $media2]),
    ]);

    expect($result['id'])->toBe('published-carousel');

    Http::assertSent(fn ($request) => str_contains($request->url(), '/media')
        && ! str_contains($request->url(), '/media_publish')
        && ($request->data()['media_type'] ?? null) === 'CAROUSEL'
        && ($request->data()['caption'] ?? null) === 'Carousel post'
    );
});

it('throws on container error status', function () {
    Http::fake([
        'graph.instagram.com/v22.0/*/media' => Http::response(['id' => 'bad-container']),
        'graph.instagram.com/v22.0/bad-container*' => Http::response([
            'status_code' => 'ERROR',
            'status' => 'Invalid media',
        ]),
    ]);

    $post = Post::factory()->create(['account_id' => $this->account->id]);
    $media = Media::factory()->create(['post_id' => $post->id, 'type' => MediaType::Image]);

    $this->driver->publish($this->account, [
        'content' => 'Will fail',
        'media' => collect([$media]),
    ]);
})->throws(RuntimeException::class, 'Invalid media');

it('gives a long Reel minutes to process, within the time the job has', function () {
    Sleep::fake();

    Http::fake([
        'graph.instagram.com/v22.0/*/media' => Http::response(['id' => 'container-vid']),
        'graph.instagram.com/v22.0/container-vid*' => Http::response(['status_code' => 'IN_PROGRESS']),
    ]);

    $post = Post::factory()->create(['account_id' => $this->account->id]);
    $media = Media::factory()->video()->create(['post_id' => $post->id]);

    expect(fn () => $this->driver->publish($this->account, ['content' => 'Long', 'media' => collect([$media])]))
        ->toThrow(RuntimeException::class, 'timed out');

    $slept = 0;
    Sleep::assertSlept(function (CarbonInterval $duration) use (&$slept) {
        $slept += $duration->totalSeconds;

        return true;
    }, 96);

    expect($slept)->toBeGreaterThan(300)
        ->and($slept)->toBeLessThan((new App\Jobs\PublishPost($post))->timeout);
});
