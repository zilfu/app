<?php

use App\Enums\PostStatus;
use App\Exceptions\OAuthRefreshException;
use App\Exceptions\PostUnpublishableException;
use App\Jobs\PublishPost;
use App\Models\Account;
use App\Models\Media;
use App\Models\PendingPostFailure;
use App\Models\Post;
use App\Services\Publishing\PublishManager;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Sleep;

beforeEach(function () {
    $this->account = Account::factory()->threads()->create();
});

it('allows enough job timeout for video container polling', function () {
    $post = Post::factory()->create(['account_id' => $this->account->id]);

    expect((new PublishPost($post))->timeout)->toBe(600);
});

it('publishes a parent post and updates status', function () {
    Http::fake([
        'graph.threads.net/v1.0/*/threads' => Http::response(['id' => 'container-1']),
        'graph.threads.net/v1.0/container-1*' => Http::response(['status' => 'FINISHED']),
        'graph.threads.net/v1.0/*/threads_publish' => Http::response(['id' => 'pub-1']),
        'graph.threads.net/v1.0/pub-1*' => Http::response(['permalink' => 'https://threads.net/t/pub1']),
    ]);

    $post = Post::factory()->create([
        'account_id' => $this->account->id,
        'metadata' => ['topic_tag' => 'tech'],
    ]);

    (new PublishPost($post))->handle(app(PublishManager::class));

    $post->refresh();

    expect($post->status)->toBe(PostStatus::Published)
        ->and($post->published_at)->not->toBeNull()
        ->and($post->metadata['platform_id'])->toBe('pub-1')
        ->and($post->metadata['permalink'])->toBe('https://threads.net/t/pub1')
        ->and($post->metadata['topic_tag'])->toBe('tech');

    Http::assertSent(fn ($request) => str_contains($request->url(), '/threads')
        && ! str_contains($request->url(), '/threads_publish')
        && ($request->data()['topic_tag'] ?? null) === 'tech'
    );
});

it('publishes children as thread chain replies', function () {
    Http::fake([
        'graph.threads.net/v1.0/*/threads' => Http::sequence()
            ->push(['id' => 'c-parent'])
            ->push(['id' => 'c-child']),
        'graph.threads.net/v1.0/c-parent*' => Http::response(['status' => 'FINISHED']),
        'graph.threads.net/v1.0/c-child*' => Http::response(['status' => 'FINISHED']),
        'graph.threads.net/v1.0/*/threads_publish' => Http::sequence()
            ->push(['id' => 'pub-parent'])
            ->push(['id' => 'pub-child']),
        'graph.threads.net/v1.0/pub-parent*' => Http::response(['permalink' => 'https://threads.net/t/parent']),
        'graph.threads.net/v1.0/pub-child*' => Http::response(['permalink' => 'https://threads.net/t/child']),
    ]);

    $parent = Post::factory()->create([
        'account_id' => $this->account->id,
        'metadata' => ['topic_tag' => 'tech'],
    ]);
    $child = Post::factory()->create([
        'account_id' => $this->account->id,
        'parent_id' => $parent->id,
        'cluster_id' => $parent->cluster_id,
        'user_id' => $parent->user_id,
        'order' => 1,
        'metadata' => ['topic_tag' => 'tech'],
    ]);

    (new PublishPost($parent))->handle(app(PublishManager::class));

    expect($parent->fresh()->metadata['platform_id'])->toBe('pub-parent')
        ->and($parent->fresh()->metadata['topic_tag'])->toBe('tech')
        ->and($child->fresh()->status)->toBe(PostStatus::Published)
        ->and($child->fresh()->metadata['platform_id'])->toBe('pub-child')
        ->and($child->fresh()->metadata['topic_tag'])->toBe('tech');

    Http::assertSent(fn ($request) => ($request->data()['reply_to_id'] ?? null) === 'pub-parent');
});

it('skips already published children on retry', function () {
    Http::fake([
        'graph.threads.net/v1.0/*/threads' => Http::sequence()
            ->push(['id' => 'c-parent'])
            ->push(['id' => 'c-child2']),
        'graph.threads.net/v1.0/c-parent*' => Http::response(['status' => 'FINISHED']),
        'graph.threads.net/v1.0/c-child2*' => Http::response(['status' => 'FINISHED']),
        'graph.threads.net/v1.0/*/threads_publish' => Http::sequence()
            ->push(['id' => 'pub-parent-new'])
            ->push(['id' => 'pub-child2']),
        'graph.threads.net/v1.0/pub-parent-new*' => Http::response(['permalink' => 'https://threads.net/t/parent-new']),
        'graph.threads.net/v1.0/pub-child2*' => Http::response(['permalink' => 'https://threads.net/t/child2']),
    ]);

    $parent = Post::factory()->create(['account_id' => $this->account->id]);

    $child1 = Post::factory()->published()->create([
        'account_id' => $this->account->id,
        'parent_id' => $parent->id,
        'cluster_id' => $parent->cluster_id,
        'user_id' => $parent->user_id,
        'order' => 1,
        'metadata' => ['platform_id' => 'pub-child1'],
    ]);

    $child2 = Post::factory()->create([
        'account_id' => $this->account->id,
        'parent_id' => $parent->id,
        'cluster_id' => $parent->cluster_id,
        'user_id' => $parent->user_id,
        'order' => 2,
    ]);

    (new PublishPost($parent))->handle(app(PublishManager::class));

    expect($child1->fresh()->metadata['platform_id'])->toBe('pub-child1')
        ->and($child2->fresh()->status)->toBe(PostStatus::Published);
});

it('marks posts as error on failure', function () {
    $parent = Post::factory()->create([
        'account_id' => $this->account->id,
        'metadata' => ['topic_tag' => 'tech'],
    ]);
    $child = Post::factory()->create([
        'account_id' => $this->account->id,
        'parent_id' => $parent->id,
        'cluster_id' => $parent->cluster_id,
        'user_id' => $parent->user_id,
        'order' => 1,
        'metadata' => ['topic_tag' => 'tech'],
    ]);

    $job = new PublishPost($parent);
    $job->failed(new \RuntimeException('API error'));

    expect($parent->fresh()->status)->toBe(PostStatus::Error)
        ->and($parent->fresh()->metadata['error'])->toBe('API error')
        ->and($parent->fresh()->metadata['topic_tag'])->toBe('tech')
        ->and($child->fresh()->status)->toBe(PostStatus::Error)
        ->and($child->fresh()->metadata['topic_tag'])->toBe('tech');
});

it('skips already published posts', function () {
    Http::fake();

    $post = Post::factory()->published()->create(['account_id' => $this->account->id]);

    (new PublishPost($post))->handle(app(PublishManager::class));

    expect($post->fresh()->status)->toBe(PostStatus::Published);

    Http::assertNothingSent();
});

it('retries processing posts', function () {
    Http::fake([
        'graph.threads.net/v1.0/*/threads' => Http::response(['id' => 'container-1']),
        'graph.threads.net/v1.0/container-1*' => Http::response(['status' => 'FINISHED']),
        'graph.threads.net/v1.0/*/threads_publish' => Http::response(['id' => 'pub-1']),
        'graph.threads.net/v1.0/pub-1*' => Http::response(['permalink' => 'https://threads.net/t/pub1']),
    ]);

    $post = Post::factory()->processing()->create(['account_id' => $this->account->id]);

    (new PublishPost($post))->handle(app(PublishManager::class));

    expect($post->fresh()->status)->toBe(PostStatus::Published);
});

it('skips draft posts', function () {
    Http::fake();

    $post = Post::factory()->draft()->create(['account_id' => $this->account->id]);

    (new PublishPost($post))->handle(app(PublishManager::class));

    expect($post->fresh()->status)->toBe(PostStatus::Draft);

    Http::assertNothingSent();
});

it('skips error posts', function () {
    Http::fake();

    $post = Post::factory()->error()->create(['account_id' => $this->account->id]);

    (new PublishPost($post))->handle(app(PublishManager::class));

    expect($post->fresh()->status)->toBe(PostStatus::Error);

    Http::assertNothingSent();
});

it('refreshes expired token before publishing', function () {
    Http::fake([
        'graph.threads.net/refresh_access_token*' => Http::response([
            'access_token' => 'refreshed-token',
            'expires_in' => 5184000,
        ]),
        'graph.threads.net/v1.0/*/threads' => Http::response(['id' => 'container-1']),
        'graph.threads.net/v1.0/container-1*' => Http::response(['status' => 'FINISHED']),
        'graph.threads.net/v1.0/*/threads_publish' => Http::response(['id' => 'pub-1']),
        'graph.threads.net/v1.0/pub-1*' => Http::response(['permalink' => 'https://threads.net/t/pub1']),
    ]);

    $account = Account::factory()->threads()->create([
        'session' => json_encode([
            'access_token' => 'expiring-token',
            'expires_at' => now()->addMinutes(30)->toIso8601String(),
        ]),
    ]);

    $post = Post::factory()->create(['account_id' => $account->id]);

    (new PublishPost($post))->handle(app(PublishManager::class));

    $session = json_decode($account->fresh()->session, true);

    expect($session['access_token'])->toBe('refreshed-token')
        ->and($post->fresh()->status)->toBe(PostStatus::Published);
});

it('skips token refresh when not near expiry', function () {
    Http::fake([
        'graph.threads.net/v1.0/*/threads' => Http::response(['id' => 'container-1']),
        'graph.threads.net/v1.0/container-1*' => Http::response(['status' => 'FINISHED']),
        'graph.threads.net/v1.0/*/threads_publish' => Http::response(['id' => 'pub-1']),
        'graph.threads.net/v1.0/pub-1*' => Http::response(['permalink' => 'https://threads.net/t/pub1']),
    ]);

    $post = Post::factory()->create(['account_id' => $this->account->id]);

    (new PublishPost($post))->handle(app(PublishManager::class));

    expect($post->fresh()->status)->toBe(PostStatus::Published);

    Http::assertNotSent(fn ($request) => str_contains($request->url(), 'refresh_access_token'));
});

it('hands the network a resized copy of an image it will not take', function () {
    Storage::fake('s3');
    Http::fake([
        'graph.threads.net/v1.0/*/threads' => Http::response(['id' => 'container-1']),
        'graph.threads.net/v1.0/container-1*' => Http::response(['status' => 'FINISHED']),
        'graph.threads.net/v1.0/*/threads_publish' => Http::response(['id' => 'pub-1']),
        'graph.threads.net/v1.0/pub-1*' => Http::response(['permalink' => 'https://threads.net/t/pub1']),
    ]);
    config(['media.publish.threads' => ['max_bytes' => 2000, 'max_width' => 100]]);

    $bytes = jpegOf(1200, 900);
    Storage::disk('s3')->put('media/big.jpg', $bytes);

    $post = Post::factory()->create(['account_id' => $this->account->id]);
    $media = Media::factory()->create([
        'post_id' => $post->id,
        'path' => 'media/big.jpg',
        'disk' => 's3',
        'width' => 1200,
        'height' => 900,
        'size' => strlen($bytes),
    ]);

    (new PublishPost($post))->handle(app(PublishManager::class));

    expect($post->fresh()->status)->toBe(PostStatus::Published)
        ->and($media->fresh()->path)->toBe('media/big.jpg')
        ->and($media->fresh()->width)->toBe(1200);

    Http::assertSent(function ($request) use ($media) {
        $url = $request->data()['image_url'] ?? null;

        return $url !== null && $url !== $media->url && str_contains($url, 'derivatives');
    });
});

it('fails an instagram post whose image is the wrong shape', function () {
    Http::fake();
    Mail::fake();

    $account = Account::factory()->instagram()->create();
    $post = Post::factory()->create(['account_id' => $account->id]);

    Media::factory()->create([
        'post_id' => $post->id,
        'name' => 'portrait.jpg',
        'width' => 1080,
        'height' => 1620,
    ]);

    PublishPost::dispatchSync($post);

    expect($post->fresh()->status)->toBe(PostStatus::Error)
        ->and($post->fresh()->metadata['error'])->toContain('portrait.jpg is 1080×1620px (0.67:1)')
        ->and($post->fresh()->metadata['error'])->toContain('between 0.8:1 and 1.91:1');

    Http::assertNothingSent();
    Mail::assertNothingSent();
    expect(PendingPostFailure::query()->exists())->toBeTrue();
});

it('fails an instagram carousel whose video is longer than a minute', function () {
    Http::fake();

    $account = Account::factory()->instagram()->create();
    $post = Post::factory()->create(['account_id' => $account->id]);
    Media::factory()->video()->create(['post_id' => $post->id, 'order' => 0, 'metadata' => ['duration' => 90.0]]);
    Media::factory()->create(['post_id' => $post->id, 'order' => 1]);

    $job = (new PublishPost($post))->withFakeQueueInteractions();
    $job->handle(app(PublishManager::class));

    $job->assertFailedWith(RuntimeException::class);
    expect($job->job->failedWith->getMessage())->toContain('the maximum in a carousel is 60s');
    Http::assertNothingSent();
});

it('publishes an image of any shape to a network without a shape rule', function () {
    Http::fake([
        'graph.threads.net/v1.0/*/threads' => Http::response(['id' => 'container-1']),
        'graph.threads.net/v1.0/container-1*' => Http::response(['status' => 'FINISHED']),
        'graph.threads.net/v1.0/*/threads_publish' => Http::response(['id' => 'pub-1']),
        'graph.threads.net/v1.0/pub-1*' => Http::response(['permalink' => 'https://threads.net/t/pub1']),
    ]);

    $post = Post::factory()->create(['account_id' => $this->account->id]);

    Media::factory()->create([
        'post_id' => $post->id,
        'name' => 'portrait.jpg',
        'width' => 1080,
        'height' => 1620,
    ]);

    PublishPost::dispatchSync($post);

    expect($post->fresh()->status)->toBe(PostStatus::Published);
});

it('fails a post carrying media the platforms will not take', function () {
    Http::fake();
    Mail::fake();

    $post = Post::factory()->create(['account_id' => $this->account->id]);
    Media::factory()->create([
        'post_id' => $post->id,
        'name' => 'huge.jpg',
        'width' => 9000,
        'height' => 8000,
    ]);

    PublishPost::dispatchSync($post);

    expect($post->fresh()->status)->toBe(PostStatus::Error)
        ->and($post->fresh()->metadata['error'])->toContain('9000×8000px');

    Http::assertNothingSent();
    Mail::assertNothingSent();
    expect(PendingPostFailure::query()->exists())->toBeTrue();
});

it('measures an unmeasured image before judging and fitting it', function () {
    Storage::fake('s3');
    Http::fake([
        'graph.threads.net/v1.0/*/threads' => Http::response(['id' => 'container-1']),
        'graph.threads.net/v1.0/container-1*' => Http::response(['status' => 'FINISHED']),
        'graph.threads.net/v1.0/*/threads_publish' => Http::response(['id' => 'pub-1']),
        'graph.threads.net/v1.0/pub-1*' => Http::response(['permalink' => 'https://threads.net/t/pub1']),
    ]);

    $bytes = jpegOf(2000, 1000);
    Storage::disk('s3')->put('media/legacy.jpg', $bytes);

    $post = Post::factory()->create(['account_id' => $this->account->id]);
    $media = Media::factory()->create([
        'post_id' => $post->id,
        'path' => 'media/legacy.jpg',
        'disk' => 's3',
        'width' => 0,
        'height' => 0,
        'size' => strlen($bytes),
    ]);

    (new PublishPost($post))->handle(app(PublishManager::class));

    expect($post->fresh()->status)->toBe(PostStatus::Published)
        ->and($media->fresh()->width)->toBe(2000)
        ->and($media->fresh()->height)->toBe(1000);

    Http::assertSent(fn ($request) => str_contains($request->data()['image_url'] ?? '', 'derivatives'));
});

it('leaves a video with no dimensions alone', function () {
    Storage::fake('s3');
    Http::fake([
        'graph.threads.net/v1.0/*/threads' => Http::response(['id' => 'container-1']),
        'graph.threads.net/v1.0/container-1*' => Http::response(['status' => 'FINISHED']),
        'graph.threads.net/v1.0/*/threads_publish' => Http::response(['id' => 'pub-1']),
        'graph.threads.net/v1.0/pub-1*' => Http::response(['permalink' => 'https://threads.net/t/pub1']),
    ]);

    $bytes = fakeMp4(3840, 2160);
    Storage::disk('s3')->put('media/legacy.mp4', $bytes);

    $post = Post::factory()->create(['account_id' => $this->account->id]);
    $media = Media::factory()->video()->create([
        'post_id' => $post->id,
        'path' => 'media/legacy.mp4',
        'disk' => 's3',
        'width' => 0,
        'height' => 0,
        'size' => strlen($bytes),
    ]);

    (new PublishPost($post))->handle(app(PublishManager::class));

    expect($post->fresh()->status)->toBe(PostStatus::Published)
        ->and($media->fresh()->width)->toBe(0)
        ->and($media->fresh()->height)->toBe(0);
});

it('fails a post whose image cannot be measured at all', function () {
    Storage::fake('s3');
    Http::fake();
    Mail::fake();

    Storage::disk('s3')->put('media/broken.jpg', 'not really a jpeg');

    $post = Post::factory()->create(['account_id' => $this->account->id]);
    Media::factory()->create([
        'post_id' => $post->id,
        'name' => 'broken.jpg',
        'path' => 'media/broken.jpg',
        'disk' => 's3',
        'width' => 0,
        'height' => 0,
    ]);

    PublishPost::dispatchSync($post);

    expect($post->fresh()->status)->toBe(PostStatus::Error)
        ->and($post->fresh()->metadata['error'])->toContain('could not be read as an image');

    Http::assertNothingSent();
    Mail::assertNothingSent();
    expect(PendingPostFailure::query()->exists())->toBeTrue();
});

it('records a pending digest for the post owner', function () {
    Mail::fake();

    $post = Post::factory()->create(['account_id' => $this->account->id]);

    $job = new PublishPost($post);
    $job->failed(new \RuntimeException('API rate limit exceeded'));

    Mail::assertNothingSent();
    $this->assertDatabaseHas('pending_post_failures', [
        'post_id' => $post->id,
        'user_id' => $post->user_id,
    ]);
});

it('sets status to processing before publishing', function () {
    Http::fake([
        'graph.threads.net/v1.0/*/threads' => Http::response(['id' => 'c-1']),
        'graph.threads.net/v1.0/c-1*' => Http::response(['status' => 'FINISHED']),
        'graph.threads.net/v1.0/*/threads_publish' => Http::response(['id' => 'p-1']),
        'graph.threads.net/v1.0/p-1*' => Http::response(['permalink' => 'https://threads.net/t/p1']),
    ]);

    $post = Post::factory()->create(['account_id' => $this->account->id]);

    $statuses = [];

    Post::updating(function (Post $post) use (&$statuses) {
        $statuses[] = $post->status;
    });

    (new PublishPost($post))->handle(app(PublishManager::class));

    expect($statuses[0])->toBe(PostStatus::Processing);
});

it('marks threads account disconnected when token is expired beyond refresh', function () {
    Http::fake([
        'graph.threads.net/refresh_access_token*' => Http::response([
            'error' => [
                'message' => 'Error validating access token: Session has expired.',
                'code' => 190,
            ],
        ], 400),
    ]);

    $account = Account::factory()->threads()->create([
        'session' => json_encode([
            'access_token' => 'expired-token',
            'expires_at' => now()->subDays(4)->toIso8601String(),
        ]),
    ]);

    $post = Post::factory()->create(['account_id' => $account->id]);

    expect(fn () => (new PublishPost($post))->handle(app(PublishManager::class)))
        ->toThrow(OAuthRefreshException::class);

    expect($account->fresh()->disconnected_at)->not->toBeNull();
});

it('marks account disconnected when refresh requires reconnect', function () {
    Http::fake([
        'api.x.com/2/oauth2/token' => Http::response([
            'error' => 'invalid_request',
            'error_description' => 'Value passed for the token was invalid.',
        ], 400),
    ]);

    $account = Account::factory()->x()->create([
        'session' => json_encode([
            'access_token' => 'expiring-x-token',
            'expires_at' => now()->addMinutes(30)->toIso8601String(),
            'refresh_token' => 'dead-x-refresh',
        ]),
    ]);

    $post = Post::factory()->create(['account_id' => $account->id]);

    expect(fn () => (new PublishPost($post))->handle(app(PublishManager::class)))
        ->toThrow(OAuthRefreshException::class);

    expect($account->fresh()->disconnected_at)->not->toBeNull();
});

it('stores no platform id when the driver names none, keeping what it did return', function () {
    Http::fake([
        'open.tiktokapis.com/v2/post/publish/video/init/' => Http::response([
            'data' => ['publish_id' => 'v_pub_url~v2-1.760'],
        ]),
        'open.tiktokapis.com/v2/post/publish/status/fetch/' => Http::response([
            'data' => ['status' => 'PUBLISH_COMPLETE'],
        ]),
    ]);

    $account = Account::factory()->tiktok()->create();
    $post = Post::factory()->create(['account_id' => $account->id]);
    Media::factory()->video()->create(['post_id' => $post->id]);

    (new PublishPost($post))->handle(app(PublishManager::class));

    $post->refresh();

    expect($post->status)->toBe(PostStatus::Published)
        ->and($post->metadata)->not->toHaveKey('platform_id')
        ->and($post->metadata['tiktok_publish_id'])->toBe('v_pub_url~v2-1.760');
});

it('checkpoints a TikTok publish id and resumes it instead of initializing a duplicate', function () {
    Sleep::fake(syncWithCarbon: true);
    $tiktokIsDown = true;

    Http::fake(function ($request) use (&$tiktokIsDown) {
        if (str_contains($request->url(), '/video/init/')) {
            return Http::response(['data' => ['publish_id' => 'resume-after-outage-1']]);
        }

        if ($tiktokIsDown) {
            return Http::response([
                'data' => [],
                'error' => ['code' => 'internal_error', 'message' => 'Something went wrong. Please try again later.'],
            ], 500);
        }

        return Http::response([
            'data' => [
                'status' => 'PUBLISH_COMPLETE',
                'publicaly_available_post_id' => ['resumed-post-id'],
            ],
        ]);
    });

    $account = Account::factory()->tiktok()->create();
    $post = Post::factory()->create(['account_id' => $account->id]);
    Media::factory()->video()->create(['post_id' => $post->id]);
    $job = new PublishPost($post);

    expect(fn () => $job->handle(app(PublishManager::class)))
        ->toThrow(\RuntimeException::class, 'timed out waiting for PUBLISH_COMPLETE status');

    expect($post->fresh()->metadata['tiktok_publish_id'])->toBe('resume-after-outage-1');

    $tiktokIsDown = false;
    $post->refresh();
    $this->travel(65)->seconds();
    $job->handle(app(PublishManager::class));

    $requests = collect(Http::recorded())->pluck(0);

    expect($post->fresh()->status)->toBe(PostStatus::Published)
        ->and($post->fresh()->metadata['platform_id'])->toBe('resumed-post-id')
        ->and($requests->filter(fn ($request) => str_contains($request->url(), '/video/init/')))->toHaveCount(1);
});

it('initializes a new TikTok publish when an errored post was edited', function () {
    Sleep::fake(syncWithCarbon: true);
    $tiktokIsDown = true;
    $initializations = 0;

    Http::fake(function ($request) use (&$initializations, &$tiktokIsDown) {
        if (str_contains($request->url(), '/video/init/')) {
            $initializations++;

            return Http::response([
                'data' => ['publish_id' => $initializations === 1 ? 'original-publish-1' : 'edited-publish-2'],
            ]);
        }

        if ($tiktokIsDown) {
            return Http::response([
                'data' => [],
                'error' => ['code' => 'internal_error', 'message' => 'Something went wrong. Please try again later.'],
            ], 500);
        }

        return Http::response([
            'data' => [
                'status' => 'PUBLISH_COMPLETE',
                'publicaly_available_post_id' => ['edited-post-id'],
            ],
        ]);
    });

    $account = Account::factory()->tiktok()->create();
    $post = Post::factory()->create([
        'account_id' => $account->id,
        'content' => 'Original content',
    ]);
    Media::factory()->video()->create(['post_id' => $post->id]);
    $job = new PublishPost($post);

    expect(fn () => $job->handle(app(PublishManager::class)))
        ->toThrow(\RuntimeException::class, 'timed out waiting for PUBLISH_COMPLETE status');

    $post->update(['content' => 'Edited content']);
    $tiktokIsDown = false;
    $this->travel(65)->seconds();
    $job->handle(app(PublishManager::class));

    $requests = collect(Http::recorded())->pluck(0);

    expect($post->fresh()->status)->toBe(PostStatus::Published)
        ->and($post->fresh()->metadata['tiktok_publish_id'])->toBe('edited-publish-2')
        ->and($post->fresh()->metadata['platform_id'])->toBe('edited-post-id')
        ->and($requests->filter(fn ($request) => str_contains($request->url(), '/video/init/')))->toHaveCount(2)
        ->and($requests->last(fn ($request) => str_contains($request->url(), '/video/init/'))->data()['post_info']['title'])
        ->toBe('Edited content');
});

it('fails a post outright when the platform refuses on permission', function () {
    Http::fake([
        'api.x.com/2/tweets' => Http::response([
            'detail' => 'You are not permitted to perform this action.',
            'status' => 403,
            'title' => 'Forbidden',
        ], 403),
    ]);
    Mail::fake();

    $account = Account::factory()->x()->create(['handler' => 'zilfu']);
    // A random paragraph is sometimes longer than X allows, and is then never sent.
    $post = Post::factory()->create(['account_id' => $account->id, 'content' => 'Hello']);

    PublishPost::dispatchSync($post);

    expect($post->fresh()->status)->toBe(PostStatus::Error)
        ->and($post->fresh()->metadata['error'])->toContain('X accepted the connection for @zilfu')
        ->and($post->fresh()->metadata['error'])->toContain('Reconnecting again will not help')
        ->and($post->fresh()->metadata['error'])->not->toContain('about:blank');

    Http::assertSentCount(1);
});

it('fails once and flags the account when meta revoked the token', function () {
    Http::fake([
        'graph.instagram.com/*' => Http::response(['error' => [
            'message' => 'Error validating access token: The session has been invalidated because the user changed their password.',
            'type' => 'OAuthException',
            'code' => 190,
            'error_subcode' => 460,
        ]], 400),
    ]);
    Mail::fake();

    $account = Account::factory()->instagram()->create(['handler' => 'atlas']);
    $post = Post::factory()->create(['account_id' => $account->id]);
    Media::factory()->video()->create(['post_id' => $post->id]);

    PublishPost::dispatchSync($post);

    expect($post->fresh()->status)->toBe(PostStatus::Error)
        ->and($post->fresh()->metadata['error'])->toContain('Instagram no longer accepts the connection for @atlas')
        ->and($account->fresh()->disconnected_at)->not->toBeNull();

    Http::assertSentCount(1);
});

it('records the tiktok creator cap on the post and pending digest without retrying', function () {
    Http::fake([
        'open.tiktokapis.com/v2/post/publish/video/init/' => Http::response([
            'error' => ['code' => 'reached_active_user_cap', 'message' => 'reached_active_user_cap'],
        ], 403),
    ]);
    Mail::fake();

    $account = Account::factory()->tiktok()->create();
    $post = Post::factory()->create(['account_id' => $account->id]);
    Media::factory()->video()->create(['post_id' => $post->id]);

    PublishPost::dispatchSync($post);

    $post->refresh();

    expect($post->status)->toBe(PostStatus::Error)
        ->and($post->metadata['failed_at'])->not->toBeNull()
        ->and($post->metadata['error'])->toContain('daily limit on the number of accounts', 'Reconnecting will not help');

    Mail::assertNothingSent();
    $this->assertDatabaseHas('pending_post_failures', ['post_id' => $post->id]);
    Http::assertSentCount(1);
});

it('still lets the queue retry a platform that merely stumbled', function () {
    Http::fake([
        'api.x.com/2/tweets' => Http::response(['title' => 'Service Unavailable'], 503),
    ]);
    Mail::fake();

    $account = Account::factory()->x()->create(['handler' => 'zilfu']);
    // A random paragraph is sometimes longer than X allows, and is then never sent.
    $post = Post::factory()->create(['account_id' => $account->id, 'content' => 'Hello']);

    expect(fn () => PublishPost::dispatchSync($post))
        ->toThrow(Illuminate\Http\Client\RequestException::class);
});

it('fails a post its driver refuses, without spending the retries', function () {
    Http::fake();
    Mail::fake();

    $account = Account::factory()->youtube()->create();
    $post = Post::factory()->create(['account_id' => $account->id]);

    PublishPost::dispatchSync($post);

    expect($post->fresh()->status)->toBe(PostStatus::Error)
        ->and($post->fresh()->metadata['error'])->toContain('YouTube requires a video.');

    Http::assertNothingSent();
    Mail::assertNothingSent();
    expect(PendingPostFailure::query()->exists())->toBeTrue();
});

it('records the refusal on a thread child its parent already outlived', function () {
    Http::fake([
        'https://videos.example.com/*' => Http::response('video-bytes'),
        'www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&upload_id=*' => Http::response(['id' => 'abc123']),
        'www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable*' => Http::response('', 200, [
            'Location' => 'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&upload_id=session-1',
        ]),
    ]);
    Mail::fake();

    $account = Account::factory()->youtube()->create();
    $parent = Post::factory()->create([
        'account_id' => $account->id,
        'metadata' => ['title' => 'My video'],
    ]);
    Media::factory()->video()->create([
        'post_id' => $parent->id,
        'metadata' => ['source_url' => 'https://videos.example.com/clip.mp4'],
    ]);
    $child = Post::factory()->create([
        'account_id' => $account->id,
        'parent_id' => $parent->id,
        'order' => 1,
    ]);

    PublishPost::dispatchSync($parent);

    expect($parent->fresh()->status)->toBe(PostStatus::Published)
        ->and($child->fresh()->status)->toBe(PostStatus::Error)
        ->and($child->fresh()->metadata['error'])->toContain('YouTube cannot publish a thread.');

    Mail::assertNothingSent();
    expect(PendingPostFailure::query()->exists())->toBeTrue();
});

it('fails a post bound for an account parked by the plan', function () {
    Http::fake();
    Mail::fake();

    $this->account->forceFill([
        'is_active' => false,
        'quota_parked_at' => now(),
    ])->save();

    $post = Post::factory()->create(['account_id' => $this->account->id]);

    PublishPost::dispatchSync($post);

    expect($post->fresh()->status)->toBe(PostStatus::Error)
        ->and($post->fresh()->metadata['error'])->toContain('your plan covers fewer accounts')
        ->and($post->fresh()->metadata['error'])->not->toContain('econnect');

    Http::assertNothingSent();
    Mail::assertNothingSent();
    expect(PendingPostFailure::query()->exists())->toBeFalse();
});

it('says the free trial ended when that is why the account was parked', function () {
    Http::fake();
    Mail::fake();

    $owner = $this->account->space->user;
    $owner->forceFill(['legacy_free_plan_at' => null, 'trial_started_at' => now()->subDays(8)])->save();
    $owner->subscriptions()->create([
        'type' => 'default', 'stripe_id' => 'sub_trial_over', 'stripe_status' => 'canceled',
        'stripe_price' => 'price_pro_test', 'quantity' => 1, 'ends_at' => now()->subDay(),
    ]);
    $this->account->forceFill(['is_active' => false, 'quota_parked_at' => now()])->save();

    $post = Post::factory()->create(['account_id' => $this->account->id]);

    PublishPost::dispatchSync($post);

    expect($post->fresh()->status)->toBe(PostStatus::Error)
        ->and($post->fresh()->metadata['error'])->toContain('your free trial has ended')
        ->and($post->fresh()->metadata['error'])->not->toContain('fewer accounts');

    Mail::assertNothingSent();
    expect(PendingPostFailure::query()->exists())->toBeFalse();
});

it('fails a post bound for an account its owner paused', function () {
    Http::fake();
    Mail::fake();

    $this->account->update(['is_active' => false]);

    $post = Post::factory()->create(['account_id' => $this->account->id]);

    PublishPost::dispatchSync($post);

    expect($post->fresh()->status)->toBe(PostStatus::Error)
        ->and($post->fresh()->metadata['error'])->toContain('is paused')
        ->and($post->fresh()->metadata['error'])->not->toContain('plan');

    Http::assertNothingSent();
    Mail::assertNothingSent();
    expect(PendingPostFailure::query()->exists())->toBeFalse();
});

it('still records a digest when a post fails for any other reason', function () {
    Http::fake();
    Mail::fake();

    $post = Post::factory()->create(['account_id' => $this->account->id]);

    (new PublishPost($post))->failed(new \RuntimeException('something else broke'));

    expect($post->fresh()->status)->toBe(PostStatus::Error);

    Mail::assertNothingSent();
    expect(PendingPostFailure::query()->exists())->toBeTrue();
});

it('still publishes through an account that is disconnected but active', function () {
    Http::fake([
        'graph.threads.net/v1.0/*/threads' => Http::response(['id' => 'container-1']),
        'graph.threads.net/v1.0/container-1*' => Http::response(['status' => 'FINISHED']),
        'graph.threads.net/v1.0/*/threads_publish' => Http::response(['id' => 'pub-1']),
        'graph.threads.net/v1.0/pub-1*' => Http::response(['permalink' => 'https://threads.net/t/pub1']),
    ]);
    Mail::fake();

    $this->account->update(['disconnected_at' => now()]);

    $post = Post::factory()->create(['account_id' => $this->account->id]);

    PublishPost::dispatchSync($post);

    expect($post->fresh()->status)->toBe(PostStatus::Published);
});

it('fails a reply at once when LinkedIn cannot process its PDF', function () {
    Sleep::fake();

    $account = Account::factory()->linkedin()->create();
    $post = Post::factory()->create(['account_id' => $account->id]);
    $child = Post::factory()->create([
        'account_id' => $account->id,
        'parent_id' => $post->id,
        'content' => 'The deck',
    ]);
    $media = Media::factory()->document()->create(['post_id' => $child->id]);

    Http::fake([
        $media->url => Http::response('fake-pdf-bytes'),
        'api.linkedin.com/rest/documents?action=initializeUpload' => Http::response([
            'value' => [
                'uploadUrl' => 'https://www.linkedin.com/dms-uploads/document/0',
                'document' => 'urn:li:document:doc-1',
            ],
        ]),
        'www.linkedin.com/dms-uploads/document/0' => Http::response('', 201),
        'api.linkedin.com/rest/documents/*' => Http::response(['status' => 'PROCESSING_FAILED']),
        'api.linkedin.com/rest/posts' => Http::response('', 201, ['x-restli-id' => 'urn:li:share:parent']),
    ]);

    $job = (new PublishPost($post))->withFakeQueueInteractions();
    $job->handle(app(PublishManager::class));

    $job->assertFailedWith(PostUnpublishableException::class);
    $job->assertNotReleased();

    // Without the fake queue, Laravel calls this when a job fails.
    $job->failed($job->job->failedWith);

    expect($post->fresh()->status)->toBe(PostStatus::Published)
        ->and($child->fresh()->status)->toBe(PostStatus::Error)
        ->and($child->fresh()->metadata['error'])->toContain('LinkedIn could not process this PDF.');
});
