<?php

use App\Enums\MediaType;
use App\Enums\ReplyKind;
use App\Exceptions\PostUnpublishableException;
use App\Models\Account;
use App\Models\Media;
use App\Services\Bluesky\SigningKey;
use App\Services\LinkPreview\LinkCardResolver;
use App\Services\LinkPreview\ThumbnailFetcher;
use App\Services\LinkPreview\UrlGuard;
use App\Services\Publishing\Drivers\BlueskyPublishDriver;
use App\Services\Publishing\PublishManager;
use App\Support\ReplyTarget;
use Firebase\JWT\JWK;
use Firebase\JWT\JWT;
use Illuminate\Http\Client\Request;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Sleep;

beforeEach(function () {
    Sleep::fake();
    $this->mock(UrlGuard::class)->shouldReceive('assertFetchable')->byDefault();
    $this->mock(LinkCardResolver::class)->shouldReceive('resolve')->andReturnNull()->byDefault();

    $this->account = Account::factory()->bluesky()->create(['sid' => 'did:plc:abcdefghijklmnopqrstuvwx']);
});

const BLUESKY_POST = 'at://did:plc:abcdefghijklmnopqrstuvwx/app.bsky.feed.post/3new';

/**
 * Fake the account's server. Pass answers to replace the usual ones of the same
 * address, or to add others.
 *
 * @param  array<string, mixed>  $answers
 */
function fakeBlueskyServer(array $answers = []): void
{
    Http::fake([
        'pds.example.com/xrpc/com.atproto.repo.createRecord' => Http::response(['uri' => BLUESKY_POST, 'cid' => 'cid-new']),
        'pds.example.com/xrpc/com.atproto.repo.uploadBlob' => fn (Request $request) => Http::response(['blob' => blueskyBlob($request->body(), $request->header('Content-Type')[0])]),
        'cdn.example.com/*' => fn (Request $request) => Http::response(basename($request->url())),
        ...$answers,
    ]);
}

function blueskyBlob(string $name, string $mime): array
{
    return ['$type' => 'blob', 'ref' => ['$link' => $name], 'mimeType' => $mime, 'size' => strlen($name)];
}

function blueskyFile(string $name, MediaType $type = MediaType::Image, ?string $alt = null): Media
{
    return Media::factory()->make([
        'type' => $type,
        'mime' => $type === MediaType::Video ? 'video/mp4' : 'image/jpeg',
        'width' => 1200,
        'height' => 800,
        'alt' => $alt,
        'metadata' => ['source_url' => "https://cdn.example.com/{$name}"],
    ]);
}

function publishToBluesky(string $content, array $media = [], ?string $replyToId = null): array
{
    return app(BlueskyPublishDriver::class)->publish(test()->account, [
        'content' => $content,
        'media' => collect($media),
        'topic_tag' => null,
    ], $replyToId);
}

/**
 * Get what was sent to create the post.
 */
function blueskyRecord(): array
{
    [$request] = Http::recorded(fn (Request $request) => str_ends_with($request->url(), 'createRecord'))->sole();

    return $request['record'];
}

it('publishes a text and links to it by the id of the account', function () {
    $this->freezeTime();
    fakeBlueskyServer();

    expect(publishToBluesky('Fresh bread every morning.'))->toBe([
        'id' => BLUESKY_POST,
        'permalink' => 'https://bsky.app/profile/did:plc:abcdefghijklmnopqrstuvwx/post/3new',
    ]);

    expect(blueskyRecord())->toBe([
        '$type' => 'app.bsky.feed.post',
        'text' => 'Fresh bread every morning.',
        'createdAt' => now()->toIso8601ZuluString('millisecond'),
    ]);
});

it('signs each request with the key of the account', function () {
    fakeBlueskyServer(['pds.example.com/xrpc/com.atproto.repo.createRecord' => Http::sequence()
        ->push(['error' => 'use_dpop_nonce'], 401, ['DPoP-Nonce' => 'nonce-1', 'WWW-Authenticate' => 'DPoP error="use_dpop_nonce"'])
        ->push(['uri' => BLUESKY_POST, 'cid' => 'cid-new']),
    ]);

    publishToBluesky('Fresh bread every morning.');

    $session = json_decode($this->account->session, true);
    $jwk = SigningKey::fromString($session['signing_key'])->publicJwk();

    [[$first], [$second]] = Http::recorded();
    $claims = fn (Request $request): array => (array) JWT::decode($request->header('DPoP')[0], JWK::parseKey($jwk, 'ES256'));

    expect($claims($first))->not->toHaveKey('nonce')
        ->and($claims($second))->toMatchArray([
            'nonce' => 'nonce-1',
            'htm' => 'POST',
            'htu' => 'https://pds.example.com/xrpc/com.atproto.repo.createRecord',
            'ath' => JWT::urlsafeB64Encode(hash('sha256', 'fake-bluesky-token', true)),
        ])
        ->and($second->header('Authorization')[0])->toBe('DPoP fake-bluesky-token')
        ->and($second->body())->toBe($first->body());
});

it('marks the links, mentions and hashtags', function () {
    fakeBlueskyServer(['public.api.bsky.app/*' => Http::response(['did' => 'did:plc:friend'])]);

    publishToBluesky('With @friend.example.com: https://example.com/menu #bread');

    expect(array_column(array_merge(...array_column(blueskyRecord()['facets'], 'features')), '$type'))->toBe([
        'app.bsky.richtext.facet#mention',
        'app.bsky.richtext.facet#link',
        'app.bsky.richtext.facet#tag',
    ]);
});

it('attaches up to four images with their descriptions', function () {
    fakeBlueskyServer();

    publishToBluesky('Two loaves.', [blueskyFile('a.jpg', alt: 'A round loaf'), blueskyFile('b.jpg')]);

    expect(blueskyRecord()['embed'])->toBe([
        '$type' => 'app.bsky.embed.images',
        'images' => [
            ['image' => blueskyBlob('a.jpg', 'image/jpeg'), 'alt' => 'A round loaf', 'aspectRatio' => ['width' => 1200, 'height' => 800]],
            ['image' => blueskyBlob('b.jpg', 'image/jpeg'), 'alt' => '', 'aspectRatio' => ['width' => 1200, 'height' => 800]],
        ],
    ]);
});

it('attaches more than four images as a gallery', function () {
    fakeBlueskyServer();

    publishToBluesky('Five loaves.', array_map(fn (int $number) => blueskyFile("{$number}.jpg"), range(1, 5)));

    $embed = blueskyRecord()['embed'];

    expect($embed['$type'])->toBe('app.bsky.embed.gallery')
        ->and($embed['items'])->toHaveCount(5)
        ->and($embed['items'][4])->toMatchArray([
            '$type' => 'app.bsky.embed.gallery#image',
            'image' => blueskyBlob('5.jpg', 'image/jpeg'),
        ]);
});

it('builds the card of a link, because Bluesky does not', function () {
    $this->mock(LinkCardResolver::class)->shouldReceive('resolve')->andReturn([
        'url' => 'https://example.com/menu',
        'title' => 'Winter menu',
        'description' => null,
        'image' => 'https://example.com/menu.jpg',
        'site_name' => 'example.com',
    ]);
    $this->mock(ThumbnailFetcher::class)->shouldReceive('fetch')
        ->with('https://example.com/menu.jpg', 1_000_000)
        ->andReturn(['bytes' => 'thumbnail', 'mime' => 'image/png']);
    fakeBlueskyServer();

    publishToBluesky('New: https://example.com/menu');

    expect(blueskyRecord()['embed'])->toBe([
        '$type' => 'app.bsky.embed.external',
        'external' => [
            'uri' => 'https://example.com/menu',
            'title' => 'Winter menu',
            'description' => '',
            'thumb' => blueskyBlob('thumbnail', 'image/png'),
        ],
    ]);
});

it('replies to the post above and names the one that started the thread', function () {
    $root = ['uri' => 'at://did:plc:abcdefghijklmnopqrstuvwx/app.bsky.feed.post/3root', 'cid' => 'cid-root'];
    $parent = ['uri' => 'at://did:plc:abcdefghijklmnopqrstuvwx/app.bsky.feed.post/3second', 'cid' => 'cid-second'];

    fakeBlueskyServer(['pds.example.com/xrpc/com.atproto.repo.getRecord*' => fn (Request $request) => match ($request['rkey']) {
        '3root' => Http::response([...$root, 'value' => ['text' => 'First']]),
        '3second' => Http::response([...$parent, 'value' => ['text' => 'Second', 'reply' => ['root' => $root, 'parent' => $root]]]),
    }]);

    publishToBluesky('Second', replyToId: $root['uri']);
    publishToBluesky('Third', replyToId: $parent['uri']);

    $replies = Http::recorded(fn (Request $request) => str_ends_with($request->url(), 'createRecord'))
        ->map(fn (array $pair) => $pair[0]['record']['reply']);

    expect($replies->values()->all())->toBe([
        ['root' => $root, 'parent' => $root],
        ['root' => $root, 'parent' => $parent],
    ]);
});

it('publishes a follow-up comment as a reply', function () {
    expect(app(PublishManager::class)->supportsReply('bluesky'))->toBeTrue();

    fakeBlueskyServer(['pds.example.com/xrpc/com.atproto.repo.getRecord*' => Http::response([
        'uri' => BLUESKY_POST, 'cid' => 'cid-post', 'value' => ['text' => 'Post'],
    ])]);

    app(BlueskyPublishDriver::class)->publishReply($this->account, [
        'content' => 'The recipe is on our site.',
        'media' => collect(),
        'topic_tag' => null,
    ], new ReplyTarget(BLUESKY_POST, ReplyKind::Thread));

    expect(blueskyRecord()['reply']['parent'])->toBe(['uri' => BLUESKY_POST, 'cid' => 'cid-post']);
});

it('gives up on a reply whose post was deleted', function () {
    fakeBlueskyServer(['pds.example.com/xrpc/com.atproto.repo.getRecord*' => Http::response(['error' => 'RecordNotFound'], 400)]);

    expect(fn () => publishToBluesky('Second', replyToId: BLUESKY_POST))
        ->toThrow(PostUnpublishableException::class, 'The Bluesky post that this one replies to was deleted.');
});

/**
 * @param  array<string, mixed>  $job  How the processing ended.
 */
function fakeBlueskyVideo(array $job, array $answers = []): void
{
    fakeBlueskyServer([
        'pds.example.com/xrpc/com.atproto.server.getServiceAuth*' => Http::response(['token' => 'upload-token']),
        'video.bsky.app/xrpc/app.bsky.video.startUpload' => Http::response(['jobId' => 'job-1', 'partSizeBytes' => 4, 'partCount' => 3]),
        'video.bsky.app/xrpc/app.bsky.video.uploadPart*' => Http::response(['sizeBytes' => 4]),
        'video.bsky.app/xrpc/app.bsky.video.finishUpload' => Http::response(['completedJobId' => 'job-2', 'jobStatus' => ['state' => 'JOB_STATE_CREATED']]),
        'video.bsky.app/xrpc/app.bsky.video.getJobStatus*' => Http::sequence()
            ->push(['jobStatus' => ['state' => 'JOB_STATE_ENCODING']])
            ->push(['jobStatus' => $job]),
        ...$answers,
    ]);
}

it('uploads a video in parts and waits until it is processed', function () {
    $blob = blueskyBlob('processed', 'video/mp4');
    fakeBlueskyVideo(['state' => 'JOB_STATE_COMPLETED', 'blob' => $blob]);

    // Its content is its name, so nine bytes.
    publishToBluesky('How we bake.', [blueskyFile('bread.mp4', MediaType::Video, 'Hands kneading dough')]);

    expect(blueskyRecord()['embed'])->toBe([
        '$type' => 'app.bsky.embed.video',
        'video' => $blob,
        'alt' => 'Hands kneading dough',
        'aspectRatio' => ['width' => 1200, 'height' => 800],
    ]);

    Http::assertSent(fn (Request $request) => str_contains($request->url(), 'getServiceAuth')
        && $request['aud'] === 'did:web:pds.example.com'
        && $request['lxm'] === 'com.atproto.repo.uploadBlob');
    Http::assertSent(fn (Request $request) => str_ends_with($request->url(), 'startUpload')
        && $request->data() === ['sizeBytes' => 9, 'mimeType' => 'video/mp4']
        && $request->header('Authorization')[0] === 'Bearer upload-token');
    Http::assertSent(fn (Request $request) => str_ends_with($request->url(), 'getJobStatus?jobId=job-2'));

    $parts = Http::recorded(fn (Request $request) => str_contains($request->url(), 'uploadPart'))
        ->map(fn (array $pair) => [parse_url($pair[0]->url(), PHP_URL_QUERY), $pair[0]->body()]);

    expect($parts->values()->all())->toBe([
        ['jobId=job-1&partNumber=1', 'brea'],
        ['jobId=job-1&partNumber=2', 'd.mp'],
        ['jobId=job-1&partNumber=3', '4'],
    ]);
});

it('uses a video that Bluesky already has, although its job reads as failed', function () {
    $blob = blueskyBlob('processed', 'video/mp4');
    fakeBlueskyVideo(['state' => 'JOB_STATE_FAILED', 'error' => 'already_exists', 'blob' => $blob]);

    publishToBluesky('How we bake.', [blueskyFile('bread.mp4', MediaType::Video)]);

    expect(blueskyRecord()['embed']['video'])->toBe($blob);
});

it('does not retry a video that Bluesky will never take', function (array $job, array $answers, string $message) {
    fakeBlueskyVideo($job, $answers);

    expect(fn () => publishToBluesky('How we bake.', [blueskyFile('bread.mp4', MediaType::Video)]))
        ->toThrow(PostUnpublishableException::class, $message);
})->with([
    'refused before the upload' => [
        [],
        fn () => ['video.bsky.app/xrpc/app.bsky.video.startUpload' => Http::response(['error' => 'DailyLimitExceeded', 'message' => 'You have reached the daily limit.'], 400)],
        'Bluesky refused this video: You have reached the daily limit.',
    ],
    'refused after the upload' => [
        ['state' => 'JOB_STATE_FAILED', 'failureCode' => 'validation_failure', 'message' => 'Unreadable file.'],
        [],
        'Bluesky could not process this video: Unreadable file.',
    ],
]);

it('retries a video after a problem on the side of Bluesky', function (array $job, array $answers, string $exception) {
    fakeBlueskyVideo($job, $answers);

    expect(fn () => publishToBluesky('How we bake.', [blueskyFile('bread.mp4', MediaType::Video)]))
        ->toThrow(fn (Exception $e) => expect($e::class)->toBe($exception));
})->with([
    'busy' => [
        [],
        fn () => ['video.bsky.app/xrpc/app.bsky.video.startUpload' => Http::response(['error' => 'ServiceOverloaded'], 503)],
        RequestException::class,
    ],
    'lost on the way to the account' => [
        ['state' => 'JOB_STATE_FAILED', 'failureCode' => 'pds_upload_failure'],
        [],
        RuntimeException::class,
    ],
]);

it('refuses what Bluesky cannot show before it uploads anything', function (string $content, Closure $media, string $message) {
    Http::fake();

    expect(fn () => publishToBluesky($content, $media()))->toThrow(PostUnpublishableException::class, $message);

    Http::assertNothingSent();
})->with([
    'too many characters' => [str_repeat('a', 301), fn () => [], "This post has 301 characters, over Bluesky's limit of 300."],
    'too many bytes' => [str_repeat('👨‍👩‍👧‍👦', 200), fn () => [], 'more emoji or special characters than Bluesky can store'],
    'a video with an image' => ['Both', fn () => [blueskyFile('a.jpg'), blueskyFile('b.mp4', MediaType::Video)], 'one video or up to 10 images, not both'],
    'eleven images' => ['Many', fn () => array_map(fn (int $number) => blueskyFile("{$number}.jpg"), range(1, 11)), 'up to 10 images'],
]);

it('never sends the token to a server on a private network', function () {
    $this->app->forgetInstance(UrlGuard::class);
    $this->app->bind(UrlGuard::class, fn () => new UrlGuard);
    Http::fake();

    $session = json_decode($this->account->session, true);
    $this->account->update(['session' => json_encode([...$session, 'server' => 'https://169.254.169.254'])]);

    expect(fn () => publishToBluesky('Fresh bread every morning.'))->toThrow(InvalidArgumentException::class);

    Http::assertNothingSent();
});
