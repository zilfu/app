<?php

use App\Exceptions\PostUnpublishableException;
use App\Models\Account;
use App\Models\Media;
use App\Models\Post;
use App\Services\Publishing\Drivers\GoogleBusinessPublishDriver;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Sleep;

const GOOGLE_BUSINESS_POSTS = 'https://mybusiness.googleapis.com/v4/accounts/100/locations/1/localPosts';

beforeEach(function () {
    Sleep::fake();

    $this->account = Account::factory()->googleBusiness('accounts/100')->create(['sid' => 'locations/1']);
    $this->driver = new GoogleBusinessPublishDriver;
});

function googleBusinessPayload(array $payload = []): array
{
    return [
        'content' => 'Fresh bread from 7 am.',
        'media' => collect(),
        'metadata' => [],
        ...$payload,
    ];
}

function googleBusinessMedia(string $type = 'image'): Media
{
    return Media::factory()->create([
        'post_id' => Post::factory()->create(['account_id' => test()->account->id])->id,
        'type' => $type,
        'metadata' => ['source_url' => 'https://images.example.com/bread.jpg'],
    ]);
}

function googleBusinessPost(string $state = 'LIVE', array $post = []): array
{
    return [
        'name' => 'accounts/100/locations/1/localPosts/55',
        'state' => $state,
        'searchUrl' => 'https://local.google.com/place?id=1&use=posts&lpsid=55',
        ...$post,
    ];
}

it('publishes text as an update', function () {
    Http::fake([GOOGLE_BUSINESS_POSTS => Http::response(googleBusinessPost())]);

    expect($this->driver->publish($this->account, googleBusinessPayload()))->toBe([
        'id' => 'accounts/100/locations/1/localPosts/55',
        'permalink' => 'https://local.google.com/place?id=1&use=posts&lpsid=55',
    ]);

    Http::assertSent(fn ($request) => $request->url() === GOOGLE_BUSINESS_POSTS
        && $request->hasHeader('Authorization', 'Bearer fake-google-business-token')
        && $request->data() === ['topicType' => 'STANDARD', 'summary' => 'Fresh bread from 7 am.']);
});

it('sends the image and the button', function () {
    Http::fake([GOOGLE_BUSINESS_POSTS => Http::response(googleBusinessPost())]);

    $this->driver->publish($this->account, googleBusinessPayload([
        'media' => collect([googleBusinessMedia()]),
        'metadata' => ['call_to_action' => 'ORDER', 'link' => 'https://example.com/order'],
    ]));

    Http::assertSent(fn ($request) => $request['media'] === [['mediaFormat' => 'PHOTO', 'sourceUrl' => 'https://images.example.com/bread.jpg']]
        && $request['callToAction'] === ['actionType' => 'ORDER', 'url' => 'https://example.com/order']);
});

it('sends the call button without a link', function () {
    Http::fake([GOOGLE_BUSINESS_POSTS => Http::response(googleBusinessPost())]);

    $this->driver->publish($this->account, googleBusinessPayload(['metadata' => ['call_to_action' => 'CALL']]));

    Http::assertSent(fn ($request) => $request['callToAction'] === ['actionType' => 'CALL']);
});

it('waits for the review and says when google rejects the post', function () {
    Http::fake([
        GOOGLE_BUSINESS_POSTS => Http::response(googleBusinessPost('PROCESSING')),
        GOOGLE_BUSINESS_POSTS.'/55' => Http::sequence()
            ->push(googleBusinessPost('PROCESSING'))
            ->push(googleBusinessPost('REJECTED')),
    ]);

    $this->driver->publish($this->account, googleBusinessPayload());
})->throws(PostUnpublishableException::class, 'Google rejected this post because it breaks its content policy.');

it('counts a post as published when the review takes longer or cannot be read', function (int $status) {
    Http::fake([
        GOOGLE_BUSINESS_POSTS => Http::response(googleBusinessPost('PROCESSING')),
        GOOGLE_BUSINESS_POSTS.'/55' => Http::response(googleBusinessPost('PROCESSING'), $status),
    ]);

    expect($this->driver->publish($this->account, googleBusinessPayload())['id'])->toBe('accounts/100/locations/1/localPosts/55');

    Http::assertSentCount($status === 200 ? 11 : 2);
})->with([200, 500]);

it('refuses what google cannot show, before calling it', function (Closure $payload, string $message, ?string $replyTo = null) {
    Http::fake();

    expect(fn () => $this->driver->publish($this->account, googleBusinessPayload($payload()), $replyTo))
        ->toThrow(PostUnpublishableException::class, $message);

    Http::assertNothingSent();
})->with([
    'a video' => [fn () => ['media' => collect([googleBusinessMedia('video')])], 'Google Business Profile does not take videos.'],
    'two images' => [fn () => ['media' => collect([googleBusinessMedia(), googleBusinessMedia()])], 'A Google Business Profile post takes one image.'],
    'a button without a link' => [fn () => ['metadata' => ['call_to_action' => 'BOOK']], 'Add the link that the Google Business Profile button opens.'],
    'a thread' => [fn () => [], 'A Google Business Profile post cannot be a thread.', 'accounts/100/locations/1/localPosts/54'],
]);

it("passes on google's reason when it refuses the post", function () {
    Http::fake([GOOGLE_BUSINESS_POSTS => Http::response(['error' => [
        'code' => 400,
        'message' => 'Request contains an invalid argument.',
        'status' => 'INVALID_ARGUMENT',
        'details' => [[
            '@type' => 'type.googleapis.com/google.mybusiness.v4.ValidationError',
            'errorDetails' => [['code' => 1000, 'field' => 'media', 'message' => 'Image is too small.']],
        ]],
    ]], 400)]);

    $this->driver->publish($this->account, googleBusinessPayload());
})->throws(PostUnpublishableException::class, 'Google refused this post: Image is too small.');

it('explains a profile that google no longer finds', function () {
    Http::fake([GOOGLE_BUSINESS_POSTS => Http::response(['error' => ['code' => 404]], 404)]);

    $this->driver->publish($this->account, googleBusinessPayload());
})->throws(PostUnpublishableException::class, 'Google cannot find this Business Profile');

it('leaves an outage to the retries', function () {
    Http::fake([GOOGLE_BUSINESS_POSTS => Http::response('', 503)]);

    $this->driver->publish($this->account, googleBusinessPayload());
})->throws(RequestException::class);
