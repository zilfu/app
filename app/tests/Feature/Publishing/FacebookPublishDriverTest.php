<?php

use App\Enums\MediaType;
use App\Exceptions\PostUnpublishableException;
use App\Models\Account;
use App\Models\Media;
use App\Models\Post;
use App\Services\Publishing\Drivers\FacebookPublishDriver;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Sleep;

beforeEach(function () {
    $this->account = Account::factory()->facebook()->create();
    $this->driver = new FacebookPublishDriver;
});

it('publishes text-only post', function () {
    Http::fake([
        'graph.facebook.com/v22.0/*/feed' => Http::response(['id' => 'fb-post-1']),
        'graph.facebook.com/v22.0/fb-post-1*' => Http::response(['permalink_url' => 'https://facebook.com/post/1']),
    ]);

    $result = $this->driver->publish($this->account, [
        'content' => 'Hello Facebook',
        'media' => collect(),
    ]);

    expect($result['id'])->toBe('fb-post-1')
        ->and($result['permalink'])->toBe('https://facebook.com/post/1');

    Http::assertSent(fn ($request) => str_contains($request->url(), '/feed')
        && $request->data()['message'] === 'Hello Facebook'
    );
});

it('publishes single image post using post_id from response', function () {
    Http::fake([
        'graph.facebook.com/v22.0/*/photos' => Http::response(['id' => 'fb-photo-1', 'post_id' => 'page_photo-1']),
        'graph.facebook.com/v22.0/page_photo-1*' => Http::response(['permalink_url' => 'https://facebook.com/photo/1']),
    ]);

    $post = Post::factory()->create(['account_id' => $this->account->id]);
    $media = Media::factory()->create(['post_id' => $post->id, 'type' => MediaType::Image]);

    $result = $this->driver->publish($this->account, [
        'content' => 'Photo post',
        'media' => collect([$media]),
    ]);

    expect($result['id'])->toBe('page_photo-1')
        ->and($result['permalink'])->toBe('https://facebook.com/photo/1');

    Http::assertSent(fn ($request) => str_contains($request->url(), '/photos')
        && $request->data()['message'] === 'Photo post'
    );
});

it('publishes multi-image post', function () {
    Http::fake([
        'graph.facebook.com/v22.0/*/photos' => Http::sequence()
            ->push(['id' => 'unpublished-1'])
            ->push(['id' => 'unpublished-2']),
        'graph.facebook.com/v22.0/*/feed' => Http::response(['id' => 'fb-multi-1']),
        'graph.facebook.com/v22.0/fb-multi-1*' => Http::response(['permalink_url' => 'https://facebook.com/multi/1']),
    ]);

    $post = Post::factory()->create(['account_id' => $this->account->id]);
    $media1 = Media::factory()->create(['post_id' => $post->id, 'type' => MediaType::Image, 'order' => 0]);
    $media2 = Media::factory()->create(['post_id' => $post->id, 'type' => MediaType::Image, 'order' => 1]);

    $result = $this->driver->publish($this->account, [
        'content' => 'Multi photo',
        'media' => collect([$media1, $media2]),
    ]);

    expect($result['id'])->toBe('fb-multi-1')
        ->and($result['permalink'])->toBe('https://facebook.com/multi/1');

    Http::assertSent(fn ($request) => str_contains($request->url(), '/photos')
        && ($request->data()['published'] ?? null) === 'false'
    );

    Http::assertSent(fn ($request) => str_contains($request->url(), '/feed')
        && isset($request->data()['attached_media[0]'])
    );
});

it('publishes video post and stores the post id, not the video id', function () {
    Http::fake([
        'graph.facebook.com/v22.0/*/videos' => Http::response(['id' => 'fb-video-1']),
        'graph.facebook.com/v22.0/fb-video-1*' => Http::response([
            'post_id' => 'page-1_post-9',
            'permalink_url' => 'https://facebook.com/video/1',
        ]),
    ]);

    $post = Post::factory()->create(['account_id' => $this->account->id]);
    $media = Media::factory()->video()->create(['post_id' => $post->id]);

    $result = $this->driver->publish($this->account, [
        'content' => 'Video post',
        'media' => collect([$media]),
    ]);

    expect($result['id'])->toBe('page-1_post-9')
        ->and($result['permalink'])->toBe('https://facebook.com/video/1');

    Http::assertSent(fn ($request) => str_contains($request->url(), '/videos')
        && $request->data()['description'] === 'Video post'
    );

    Http::assertSent(fn ($request) => str_contains(urldecode($request->url()), 'fields=post_id,permalink_url'));
});

it('restores the page prefix when the video node answers a bare post id', function () {
    $this->account->update(['sid' => '702546486271301']);

    Http::fake([
        'graph.facebook.com/v22.0/*/videos' => Http::response(['id' => 'fb-video-3']),
        'graph.facebook.com/v22.0/fb-video-3*' => Http::response([
            'post_id' => '122188635182903739',
            'permalink_url' => 'https://facebook.com/video/3',
        ]),
    ]);

    $post = Post::factory()->create(['account_id' => $this->account->id]);
    $media = Media::factory()->video()->create(['post_id' => $post->id]);

    $result = $this->driver->publish($this->account, [
        'content' => 'Bare post id',
        'media' => collect([$media]),
    ]);

    expect($result['id'])->toBe('702546486271301_122188635182903739');
});

it('absolutizes the site-relative permalink a video node answers', function () {
    Http::fake([
        'graph.facebook.com/v22.0/*/videos' => Http::response(['id' => 'fb-video-4']),
        'graph.facebook.com/v22.0/fb-video-4*' => Http::response([
            'post_id' => 'page-1_post-4',
            'permalink_url' => '/reel/1052878411006366/',
        ]),
    ]);

    $post = Post::factory()->create(['account_id' => $this->account->id]);
    $media = Media::factory()->video()->create(['post_id' => $post->id]);

    $result = $this->driver->publish($this->account, [
        'content' => 'Reel',
        'media' => collect([$media]),
    ]);

    expect($result['permalink'])->toBe('https://www.facebook.com/reel/1052878411006366/');
});

it('keeps the video id when a still-transcoding video reports no post id', function () {
    Http::fake([
        'graph.facebook.com/v22.0/*/videos' => Http::response(['id' => 'fb-video-2']),
        'graph.facebook.com/v22.0/fb-video-2*' => Http::response(['permalink_url' => 'https://facebook.com/video/2']),
    ]);

    $post = Post::factory()->create(['account_id' => $this->account->id]);
    $media = Media::factory()->video()->create(['post_id' => $post->id]);

    $result = $this->driver->publish($this->account, [
        'content' => 'Still processing',
        'media' => collect([$media]),
    ]);

    expect($result['id'])->toBe('fb-video-2')
        ->and($result['permalink'])->toBe('https://facebook.com/video/2');
});

it('succeeds even when permalink fetch fails', function () {
    Http::fake([
        'graph.facebook.com/v22.0/*/feed' => Http::response(['id' => 'fb-post-2']),
        'graph.facebook.com/v22.0/fb-post-2*' => Http::response(['error' => 'not found'], 400),
    ]);

    $result = $this->driver->publish($this->account, [
        'content' => 'Post without permalink',
        'media' => collect(),
    ]);

    expect($result['id'])->toBe('fb-post-2')
        ->and($result['permalink'])->toBeNull();
});

it('waits for facebook to fetch a large video instead of posting it again', function () {
    $timeout = null;

    Http::fake(function ($request, $options) use (&$timeout) {
        if (str_ends_with($request->url(), '/videos')) {
            $timeout = $options['timeout'];
        }

        return Http::response(['id' => 'fb-video-1']);
    });

    $post = Post::factory()->create(['account_id' => $this->account->id]);
    $media = Media::factory()->video()->create(['post_id' => $post->id]);

    $this->driver->publish($this->account, ['content' => 'Long one', 'media' => collect([$media])]);

    expect($timeout)->toBeGreaterThanOrEqual(300)
        ->and($timeout)->toBeLessThan((new App\Jobs\PublishPost($post))->timeout);
});

it('publishes a photo story', function () {
    Http::fake([
        'graph.facebook.com/v22.0/*/photos' => Http::response(['id' => 'photo-1']),
        'graph.facebook.com/v22.0/*/photo_stories' => Http::response(['success' => true, 'post_id' => '900']),
        'graph.facebook.com/v22.0/*/stories*' => Http::response(['data' => [
            ['post_id' => '899', 'url' => 'https://facebook.com/stories/899'],
            ['post_id' => '900', 'url' => 'https://facebook.com/stories/900'],
        ]]),
    ]);

    $post = Post::factory()->create(['account_id' => $this->account->id]);
    $media = Media::factory()->create(['post_id' => $post->id, 'type' => MediaType::Image]);

    $result = $this->driver->publish($this->account, [
        'content' => 'Only kept in Zilfu',
        'media' => collect([$media]),
        'metadata' => ['post_type' => 'story'],
    ]);

    expect($result)->toBe(['id' => '900', 'permalink' => 'https://facebook.com/stories/900']);

    Http::assertSent(fn ($request) => str_ends_with($request->url(), '/photos')
        && $request->data()['published'] === 'false'
        && ! array_key_exists('message', $request->data()));
    Http::assertSent(fn ($request) => str_ends_with($request->url(), '/photo_stories')
        && $request->data()['photo_id'] === 'photo-1');
});

it('publishes a video story once facebook has the whole file', function () {
    Sleep::fake();
    Http::fake([
        'graph.facebook.com/v22.0/*/video_stories' => Http::sequence()
            ->push(['video_id' => 'video-1', 'upload_url' => 'https://rupload.facebook.com/video-upload/v22.0/video-1'])
            ->push(['success' => true, 'post_id' => 901]),
        'rupload.facebook.com/*' => Http::response(['success' => true]),
        'graph.facebook.com/v22.0/video-1*' => Http::sequence()
            ->push(['status' => ['video_status' => 'processing', 'uploading_phase' => ['status' => 'in_progress']]])
            ->push(['status' => ['video_status' => 'processing', 'uploading_phase' => ['status' => 'complete']]]),
        // The story is out by now, so a missing link must not fail the post.
        'graph.facebook.com/v22.0/*/stories*' => Http::response([], 500),
    ]);

    $post = Post::factory()->create(['account_id' => $this->account->id]);
    $media = Media::factory()->video()->create(['post_id' => $post->id]);

    $result = $this->driver->publish($this->account, [
        'content' => '',
        'media' => collect([$media]),
        'metadata' => ['post_type' => 'story'],
    ]);

    expect($result)->toBe(['id' => '901', 'permalink' => null]);

    Http::assertSent(fn ($request) => str_contains($request->url(), 'rupload.facebook.com')
        && $request->header('file_url') === [$media->url]
        && str_starts_with($request->header('Authorization')[0], 'OAuth '));
    Http::assertSent(fn ($request) => ($request->data()['upload_phase'] ?? null) === 'finish'
        && $request->data()['video_id'] === 'video-1');

    Sleep::assertSleptTimes(1);
});

it('says why facebook could not take the video of a story', function () {
    Http::fake([
        'graph.facebook.com/v22.0/*/video_stories' => Http::response(['video_id' => 'video-1', 'upload_url' => 'https://rupload.facebook.com/video-1']),
        'rupload.facebook.com/*' => Http::response(['success' => true]),
        'graph.facebook.com/v22.0/video-1*' => Http::response(['status' => [
            'video_status' => 'error',
            'processing_phase' => ['status' => 'error', 'error' => ['message' => 'Resolution too low']],
        ]]),
    ]);

    $post = Post::factory()->create(['account_id' => $this->account->id]);

    expect(fn () => $this->driver->publish($this->account, [
        'content' => '',
        'media' => collect([Media::factory()->video()->create(['post_id' => $post->id])]),
        'metadata' => ['post_type' => 'story'],
    ]))->toThrow(RuntimeException::class, 'Facebook could not process the video: Resolution too low');

    Http::assertNotSent(fn ($request) => ($request->data()['upload_phase'] ?? null) === 'finish');
});

it('refuses a story without exactly one file', function () {
    Http::fake();

    expect(fn () => $this->driver->publish($this->account, [
        'content' => 'Text only',
        'media' => collect(),
        'metadata' => ['post_type' => 'story'],
    ]))->toThrow(PostUnpublishableException::class);

    Http::assertNothingSent();
});
