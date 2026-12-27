<?php

use App\Enums\MediaType;
use App\Exceptions\PostUnpublishableException;
use App\Models\Account;
use App\Models\Media;
use App\Models\Post;
use App\Services\Publishing\Drivers\LinkedInPublishDriver;
use Illuminate\Support\Facades\Http;

/**
 * An IP address, so the URL guard needs no DNS.
 */
const CARD_URL = 'https://93.184.216.34/post';

beforeEach(function () {
    config(['filesystems.disks.s3.url' => 'https://s3.test']);
    $this->account = Account::factory()->linkedin()->create([
        'sid' => 'urn:li:person:person-abc',
    ]);
    $this->driver = app(LinkedInPublishDriver::class);
});

it('publishes a text-only post', function () {
    Http::fake([
        'api.linkedin.com/rest/posts' => Http::response('', 201, [
            'x-restli-id' => 'urn:li:share:111',
        ]),
    ]);

    $result = $this->driver->publish($this->account, [
        'content' => 'Hello LinkedIn',
        'media' => collect(),
    ]);

    expect($result['id'])->toBe('urn:li:share:111')
        ->and($result['permalink'])->toBe('https://www.linkedin.com/feed/update/urn:li:share:111/');

    Http::assertSent(fn ($request) => str_contains($request->url(), '/rest/posts')
        && $request->data()['author'] === 'urn:li:person:person-abc'
        && $request->data()['commentary'] === 'Hello LinkedIn'
        && $request->data()['lifecycleState'] === 'PUBLISHED'
        && $request->data()['visibility'] === 'PUBLIC'
        && $request->header('LinkedIn-Version')[0] === config('services.linkedin.api_version')
        && $request->header('X-Restli-Protocol-Version')[0] === '2.0.0'
        && str_starts_with($request->header('Authorization')[0], 'Bearer ')
    );
});

it('escapes little-text reserved characters so the post is not truncated', function () {
    Http::fake([
        'api.linkedin.com/rest/posts' => Http::response('', 201, [
            'x-restli-id' => 'urn:li:share:escape',
        ]),
    ]);

    $content = 'Check your data (IDs, permissions). '
        .'Learn more: https://example.com/ #DataQuality #Café';

    $this->driver->publish($this->account, [
        'content' => $content,
        'media' => collect(),
    ]);

    $expected = 'Check your data \(IDs, permissions\). '
        .'Learn more: https://example.com/ \#DataQuality \#Café';

    Http::assertSent(fn ($request) => str_contains($request->url(), '/rest/posts')
        && $request->data()['commentary'] === $expected
    );
});

it('publishes a single image post', function () {
    $post = Post::factory()->create(['account_id' => $this->account->id]);
    $media = Media::factory()->create(['post_id' => $post->id, 'type' => MediaType::Image, 'alt' => 'A nice photo']);

    Http::fake([
        'api.linkedin.com/rest/images?action=initializeUpload' => Http::response([
            'value' => [
                'uploadUrl' => 'https://www.linkedin.com/dms-uploads/image/0',
                'image' => 'urn:li:image:img-1',
                'uploadUrlExpiresAt' => 1900000000000,
            ],
        ]),
        'www.linkedin.com/dms-uploads/image/0' => Http::response('', 201),
        'api.linkedin.com/rest/posts' => Http::response('', 201, [
            'x-restli-id' => 'urn:li:share:222',
        ]),
        $media->url => Http::response('fake-image-bytes'),
    ]);

    $result = $this->driver->publish($this->account, [
        'content' => 'Image post',
        'media' => collect([$media]),
    ]);

    expect($result['id'])->toBe('urn:li:share:222');

    Http::assertSent(fn ($request) => str_contains($request->url(), '/rest/images?action=initializeUpload')
        && $request->data()['initializeUploadRequest']['owner'] === 'urn:li:person:person-abc'
    );

    Http::assertSent(fn ($request) => str_contains($request->url(), '/rest/posts')
        && ($request->data()['content']['media']['id'] ?? null) === 'urn:li:image:img-1'
        && ($request->data()['content']['media']['altText'] ?? null) === 'A nice photo'
    );
});

it('publishes a multi-image post', function () {
    $post = Post::factory()->create(['account_id' => $this->account->id]);
    $m1 = Media::factory()->create(['post_id' => $post->id, 'type' => MediaType::Image, 'order' => 0, 'alt' => 'first']);
    $m2 = Media::factory()->create(['post_id' => $post->id, 'type' => MediaType::Image, 'order' => 1, 'alt' => 'second']);

    Http::fake([
        'api.linkedin.com/rest/images?action=initializeUpload' => Http::sequence()
            ->push([
                'value' => [
                    'uploadUrl' => 'https://www.linkedin.com/dms-uploads/image/a',
                    'image' => 'urn:li:image:img-a',
                ],
            ])
            ->push([
                'value' => [
                    'uploadUrl' => 'https://www.linkedin.com/dms-uploads/image/b',
                    'image' => 'urn:li:image:img-b',
                ],
            ]),
        'www.linkedin.com/dms-uploads/image/*' => Http::response('', 201),
        'api.linkedin.com/rest/posts' => Http::response('', 201, [
            'x-restli-id' => 'urn:li:share:multi',
        ]),
        $m1->url => Http::response('bytes-a'),
        $m2->url => Http::response('bytes-b'),
    ]);

    $result = $this->driver->publish($this->account, [
        'content' => 'Carousel post',
        'media' => collect([$m1, $m2]),
    ]);

    expect($result['id'])->toBe('urn:li:share:multi');

    Http::assertSent(fn ($request) => str_contains($request->url(), '/rest/posts')
        && isset($request->data()['content']['multiImage']['images'])
        && count($request->data()['content']['multiImage']['images']) === 2
        && $request->data()['content']['multiImage']['images'][0]['id'] === 'urn:li:image:img-a'
        && $request->data()['content']['multiImage']['images'][1]['id'] === 'urn:li:image:img-b'
    );
});

it('publishes a video post with chunked upload', function () {
    $post = Post::factory()->create(['account_id' => $this->account->id]);
    $media = Media::factory()->video()->create(['post_id' => $post->id]);

    Http::fake([
        $media->url => Http::response('fake-video-bytes'),
        'api.linkedin.com/rest/videos?action=initializeUpload' => Http::response([
            'value' => [
                'video' => 'urn:li:video:vid-1',
                'uploadToken' => 'upload-token-1',
                'uploadInstructions' => [
                    [
                        'uploadUrl' => 'https://www.linkedin.com/dms-uploads/video/0',
                        'firstByte' => 0,
                        'lastByte' => 15,
                    ],
                ],
            ],
        ]),
        'www.linkedin.com/dms-uploads/video/0' => Http::response('', 201, ['etag' => '"part-1-etag"']),
        'api.linkedin.com/rest/videos?action=finalizeUpload' => Http::response('', 200),
        'api.linkedin.com/rest/videos/urn%3Ali%3Avideo%3Avid-1' => Http::response(['status' => 'AVAILABLE']),
        'api.linkedin.com/rest/posts' => Http::response('', 201, [
            'x-restli-id' => 'urn:li:share:video',
        ]),
    ]);

    $result = $this->driver->publish($this->account, [
        'content' => 'Video post',
        'media' => collect([$media]),
    ]);

    expect($result['id'])->toBe('urn:li:share:video');

    Http::assertSent(fn ($request) => str_contains($request->url(), '/rest/videos?action=finalizeUpload')
        && $request->data()['finalizeUploadRequest']['video'] === 'urn:li:video:vid-1'
        && $request->data()['finalizeUploadRequest']['uploadToken'] === 'upload-token-1'
        && $request->data()['finalizeUploadRequest']['uploadedPartIds'] === ['part-1-etag']
    );

    Http::assertSent(fn ($request) => str_contains($request->url(), '/rest/posts')
        && ($request->data()['content']['media']['id'] ?? null) === 'urn:li:video:vid-1'
    );
});

it('throws when video processing fails', function () {
    $post = Post::factory()->create(['account_id' => $this->account->id]);
    $media = Media::factory()->video()->create(['post_id' => $post->id]);

    Http::fake([
        $media->url => Http::response('fake-video-bytes'),
        'api.linkedin.com/rest/videos?action=initializeUpload' => Http::response([
            'value' => [
                'video' => 'urn:li:video:bad',
                'uploadToken' => 'token',
                'uploadInstructions' => [
                    ['uploadUrl' => 'https://www.linkedin.com/dms-uploads/video/0', 'firstByte' => 0, 'lastByte' => 15],
                ],
            ],
        ]),
        'www.linkedin.com/dms-uploads/video/0' => Http::response('', 201, ['etag' => '"e"']),
        'api.linkedin.com/rest/videos?action=finalizeUpload' => Http::response('', 200),
        'api.linkedin.com/rest/videos/urn%3Ali%3Avideo%3Abad' => Http::response(['status' => 'PROCESSING_FAILED']),
    ]);

    $this->driver->publish($this->account, [
        'content' => 'Will fail',
        'media' => collect([$media]),
    ]);
})->throws(RuntimeException::class, 'PROCESSING_FAILED');

it('posts as organization when sid is org urn', function () {
    $orgAccount = Account::factory()->linkedin()->create([
        'sid' => 'urn:li:organization:111',
    ]);

    Http::fake([
        'api.linkedin.com/rest/posts' => Http::response('', 201, [
            'x-restli-id' => 'urn:li:share:org-1',
        ]),
    ]);

    $result = $this->driver->publish($orgAccount, [
        'content' => 'From the company page',
        'media' => collect(),
    ]);

    expect($result['id'])->toBe('urn:li:share:org-1');

    Http::assertSent(fn ($request) => str_contains($request->url(), '/rest/posts')
        && $request->data()['author'] === 'urn:li:organization:111'
    );
});

it('attaches a link card so LinkedIn renders a preview', function () {
    Http::fake([
        '93.184.216.34/post' => Http::response(
            '<html><head>
                <meta property="og:title" content="A post worth sharing">
                <meta property="og:description" content="What it is about.">
                <meta property="og:image" content="/card.png">
            </head></html>',
            headers: ['Content-Type' => 'text/html; charset=utf-8'],
        ),
        '93.184.216.34/card.png' => Http::response('png-bytes', headers: ['Content-Type' => 'image/png']),
        'api.linkedin.com/rest/images?action=initializeUpload' => Http::response([
            'value' => [
                'uploadUrl' => 'https://www.linkedin.com/dms-uploads/image/thumb',
                'image' => 'urn:li:image:card',
            ],
        ]),
        'www.linkedin.com/dms-uploads/image/thumb' => Http::response('', 201),
        'api.linkedin.com/rest/posts' => Http::response('', 201, [
            'x-restli-id' => 'urn:li:share:card',
        ]),
    ]);

    $result = $this->driver->publish($this->account, [
        'content' => 'Read this: '.CARD_URL,
        'media' => collect(),
    ]);

    expect($result['id'])->toBe('urn:li:share:card');

    Http::assertSent(fn ($request) => str_contains($request->url(), '/rest/posts')
        && ($request->data()['content']['article'] ?? null) === [
            'source' => CARD_URL,
            'title' => 'A post worth sharing',
            'description' => 'What it is about.',
            'thumbnail' => 'urn:li:image:card',
        ]
    );

    Http::assertSent(fn ($request) => $request->url() === 'https://www.linkedin.com/dms-uploads/image/thumb'
        && $request->body() === 'png-bytes'
    );
});

it('publishes the card without a thumbnail when the image is a format LinkedIn will not take', function () {
    Http::fake([
        '93.184.216.34/post' => Http::response(
            '<html><head>
                <meta property="og:title" content="A post worth sharing">
                <meta property="og:image" content="/card.webp">
            </head></html>',
            headers: ['Content-Type' => 'text/html'],
        ),
        '93.184.216.34/card.webp' => Http::response('webp-bytes', headers: ['Content-Type' => 'image/webp']),
        'api.linkedin.com/rest/posts' => Http::response('', 201, [
            'x-restli-id' => 'urn:li:share:nothumb',
        ]),
    ]);

    $this->driver->publish($this->account, [
        'content' => CARD_URL,
        'media' => collect(),
    ]);

    Http::assertSent(fn ($request) => str_contains($request->url(), '/rest/posts')
        && ($request->data()['content']['article'] ?? null) === [
            'source' => CARD_URL,
            'title' => 'A post worth sharing',
        ]
    );

    Http::assertNotSent(fn ($request) => str_contains($request->url(), '/rest/images'));
});

it('publishes plain text when the link has no card to show', function () {
    Http::fake([
        '93.184.216.34/post' => Http::response('{"ok":true}', headers: ['Content-Type' => 'application/json']),
        'api.linkedin.com/rest/posts' => Http::response('', 201, [
            'x-restli-id' => 'urn:li:share:bare',
        ]),
    ]);

    $this->driver->publish($this->account, [
        'content' => CARD_URL,
        'media' => collect(),
    ]);

    Http::assertSent(fn ($request) => str_contains($request->url(), '/rest/posts')
        && ! isset($request->data()['content'])
    );
});

it('leaves the link alone when the post carries media, since content holds one or the other', function () {
    $post = Post::factory()->create(['account_id' => $this->account->id]);
    $media = Media::factory()->create(['post_id' => $post->id, 'type' => MediaType::Image, 'alt' => 'A nice photo']);

    Http::fake([
        'api.linkedin.com/rest/images?action=initializeUpload' => Http::response([
            'value' => [
                'uploadUrl' => 'https://www.linkedin.com/dms-uploads/image/0',
                'image' => 'urn:li:image:img-1',
            ],
        ]),
        'www.linkedin.com/dms-uploads/image/0' => Http::response('', 201),
        'api.linkedin.com/rest/posts' => Http::response('', 201, [
            'x-restli-id' => 'urn:li:share:media-wins',
        ]),
        $media->url => Http::response('fake-image-bytes'),
    ]);

    $this->driver->publish($this->account, [
        'content' => 'Read this: '.CARD_URL,
        'media' => collect([$media]),
    ]);

    Http::assertSent(fn ($request) => str_contains($request->url(), '/rest/posts')
        && ($request->data()['content']['media']['id'] ?? null) === 'urn:li:image:img-1'
        && ! isset($request->data()['content']['article'])
    );

    Http::assertNotSent(fn ($request) => str_contains($request->url(), '93.184.216.34'));
});

it('uploads each part of a video from the range LinkedIn asked for', function () {
    $downloads = watchDownloadedFiles();

    $post = Post::factory()->create(['account_id' => $this->account->id]);
    $media = Media::factory()->video()->create(['post_id' => $post->id]);

    Http::fake([
        $media->url => Http::response('first-part|second-part'),
        'api.linkedin.com/rest/videos?action=initializeUpload' => Http::response([
            'value' => [
                'video' => 'urn:li:video:vid-1',
                'uploadInstructions' => [
                    ['uploadUrl' => 'https://www.linkedin.com/dms-uploads/video/0', 'firstByte' => 0, 'lastByte' => 10],
                    ['uploadUrl' => 'https://www.linkedin.com/dms-uploads/video/1', 'firstByte' => 11, 'lastByte' => 21],
                ],
            ],
        ]),
        'www.linkedin.com/dms-uploads/video/0' => Http::response('', 201, ['etag' => '"one"']),
        'www.linkedin.com/dms-uploads/video/1' => Http::response('', 201, ['etag' => '"two"']),
        'api.linkedin.com/rest/videos?action=finalizeUpload' => Http::response(),
        'api.linkedin.com/rest/videos/urn%3Ali%3Avideo%3Avid-1' => Http::response(['status' => 'AVAILABLE']),
        'api.linkedin.com/rest/posts' => Http::response('', 201, ['x-restli-id' => 'urn:li:share:video']),
    ]);

    $this->driver->publish($this->account, ['content' => 'Two parts', 'media' => collect([$media])]);

    Http::assertSent(fn ($request) => str_ends_with($request->url(), '/video/0') && $request->body() === 'first-part|');
    Http::assertSent(fn ($request) => str_ends_with($request->url(), '/video/1') && $request->body() === 'second-part');
    Http::assertSent(fn ($request) => str_contains($request->url(), 'initializeUpload')
        && $request->data()['initializeUploadRequest']['fileSizeBytes'] === 22);
    Http::assertSent(fn ($request) => str_contains($request->url(), 'finalizeUpload')
        && $request->data()['finalizeUploadRequest']['uploadedPartIds'] === ['one', 'two']);

    expect($downloads)->toHaveCount(1)
        ->and(file_exists($downloads[0]))->toBeFalse();
});

/**
 * Fake the upload of a document that ends in the given status.
 */
function fakeLinkedInDocument(Media $media, string $status = 'AVAILABLE'): void
{
    Http::fake([
        $media->url => Http::response('fake-pdf-bytes'),
        'api.linkedin.com/rest/documents?action=initializeUpload' => Http::response([
            'value' => [
                'uploadUrl' => 'https://www.linkedin.com/dms-uploads/document/0',
                'document' => 'urn:li:document:doc-1',
            ],
        ]),
        'www.linkedin.com/dms-uploads/document/0' => Http::response('', 201),
        'api.linkedin.com/rest/documents/urn%3Ali%3Adocument%3Adoc-1' => Http::response(['status' => $status]),
        'api.linkedin.com/rest/posts' => Http::response('', 201, ['x-restli-id' => 'urn:li:share:document']),
    ]);
}

it('publishes a PDF as a document post', function () {
    $media = Media::factory()->document()->create(['name' => 'Five hiring tips.PDF']);
    fakeLinkedInDocument($media);

    $result = $this->driver->publish($this->account, [
        'content' => 'Swipe through',
        'media' => collect([$media]),
    ]);

    expect($result['id'])->toBe('urn:li:share:document');

    Http::assertSent(fn ($request) => str_contains($request->url(), '/rest/documents?action=initializeUpload')
        && $request->data()['initializeUploadRequest']['owner'] === 'urn:li:person:person-abc'
    );

    Http::assertSent(fn ($request) => str_contains($request->url(), '/dms-uploads/document/0')
        && $request->method() === 'PUT'
        && $request->hasHeader('Content-Type', 'application/pdf')
        && $request->body() === 'fake-pdf-bytes'
    );

    Http::assertSent(fn ($request) => str_contains($request->url(), '/rest/posts')
        && $request->data()['commentary'] === 'Swipe through'
        && $request->data()['content'] === ['media' => ['id' => 'urn:li:document:doc-1', 'title' => 'Five hiring tips']]
    );
});

it('titles a document with the title of the post, and always gives it one', function (?string $name, array $metadata, string $title) {
    $media = Media::factory()->document()->create(['name' => $name]);
    fakeLinkedInDocument($media);

    $this->driver->publish($this->account, [
        'content' => 'Swipe through',
        'media' => collect([$media]),
        'metadata' => $metadata,
    ]);

    Http::assertSent(fn ($request) => str_contains($request->url(), '/rest/posts')
        && $request->data()['content']['media']['title'] === $title
    );
})->with([
    'the title of the post' => ['final-v3.pdf', ['title' => 'Hiring in 2027'], 'Hiring in 2027'],
    'a name that is not ascii' => ['Über uns.pdf', [], 'Über uns'],
    'no name' => [null, [], 'Document'],
]);

it('says what to check when LinkedIn cannot process a PDF', function () {
    $media = Media::factory()->document()->create();
    fakeLinkedInDocument($media, 'PROCESSING_FAILED');

    expect(fn () => $this->driver->publish($this->account, [
        'content' => 'Swipe through',
        'media' => collect([$media]),
    ]))->toThrow(PostUnpublishableException::class, 'LinkedIn could not process this PDF.');

    Http::assertNotSent(fn ($request) => str_contains($request->url(), '/rest/posts'));
});
