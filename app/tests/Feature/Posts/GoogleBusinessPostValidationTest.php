<?php

use App\Enums\PostStatus;
use App\Models\Account;
use App\Models\Post;
use App\Models\Space;
use Illuminate\Support\Facades\Storage;
use Illuminate\Testing\TestResponse;

beforeEach(function () {
    Storage::fake('s3');

    $this->space = Space::factory()->create();
    $this->account = Account::factory()->for($this->space)->googleBusiness()->create();
});

function googleBusinessUpload(string $name, string $contents): string
{
    $path = 'uploads/'.test()->space->user->id."/{$name}";
    Storage::disk('s3')->put($path, $contents);

    return Storage::disk('s3')->url($path);
}

function googleBusinessImage(string $name = 'bread.jpg'): array
{
    return ['url' => googleBusinessUpload($name, fakeJpeg(1200, 900)), 'type' => 'image'];
}

function createGoogleBusinessPost(array $item): TestResponse
{
    return test()->actingAs(test()->space->user)
        ->withCookie('space_id', (string) test()->space->id)
        ->post('/spaces/'.test()->space->id.'/posts', [
            'at' => now()->addHour()->getTimestampMs(),
            'is_draft' => false,
            'space_id' => test()->space->id,
            'items' => [[
                'account_id' => test()->account->id,
                'social' => 'google_business',
                'main' => ['content' => 'Fresh bread from 7 am.'],
                ...$item,
            ]],
        ]);
}

function updateGoogleBusinessPost(array $payload): TestResponse
{
    $post = Post::factory()
        ->for(test()->space->user)
        ->for(test()->account)
        ->create([
            'status' => PostStatus::Scheduled,
            'scheduled_at' => now()->addHour(),
            'metadata' => ['call_to_action' => 'BOOK', 'link' => 'https://example.com/book'],
        ]);

    return test()->actingAs(test()->space->user)
        ->withCookie('space_id', (string) test()->space->id)
        ->put('/spaces/'.test()->space->id.'/posts/'.$post->id, $payload);
}

it('saves a post with an image and a button', function () {
    createGoogleBusinessPost([
        'main' => ['content' => 'Fresh bread from 7 am.', 'media' => [googleBusinessImage()]],
        'metadata' => ['call_to_action' => 'LEARN_MORE', 'link' => 'https://example.com'],
    ])->assertRedirect()->assertSessionHasNoErrors();

    expect($this->account->posts()->sole()->metadata)
        ->toEqual(['call_to_action' => 'LEARN_MORE', 'link' => 'https://example.com']);
});

it('refuses a new post that google would not show', function (Closure $item, string $message) {
    createGoogleBusinessPost($item())->assertSessionHasErrors(['items.0.social' => $message]);

    expect($this->account->posts()->count())->toBe(0);
})->with([
    'a video' => [
        fn () => ['main' => ['content' => 'Hi', 'media' => [['url' => googleBusinessUpload('clip.mp4', fakeMp4(1080, 1920, seconds: 5)), 'type' => 'video']]]],
        'Google Business Profile does not take videos. Use an image, or take the profile off this post.',
    ],
    'two images' => [
        fn () => ['main' => ['content' => 'Hi', 'media' => [googleBusinessImage(), googleBusinessImage('two.jpg')]]],
        'A Google Business Profile post takes one image. Remove the others, or take the profile off this post.',
    ],
    'a button without a link' => [
        fn () => ['metadata' => ['call_to_action' => 'SHOP']],
        'Add the link that the Google Business Profile button opens.',
    ],
    'a link without a button' => [
        fn () => ['metadata' => ['link' => 'https://example.com']],
        'Choose a button for the link. Google Business Profile only shows links on a button.',
    ],
    'a thread' => [
        fn () => ['children' => [['content' => 'More']]],
        'A Google Business Profile post cannot be a thread. Remove the extra parts, or take the profile off this post.',
    ],
]);

it('refuses a button that google does not have', function () {
    createGoogleBusinessPost(['metadata' => ['call_to_action' => 'DANCE', 'link' => 'https://example.com']])
        ->assertSessionHasErrors('items.0.metadata.call_to_action');
});

it('refuses text over 1,500 characters', function () {
    createGoogleBusinessPost(['main' => ['content' => str_repeat('a', 1501)]])
        ->assertSessionHasErrors(['items.0.main.content' => 'Content for Google Business Profile cannot exceed 1500 characters.']);
});

it('checks an update together with what the post keeps', function (array $payload, ?string $field) {
    $response = updateGoogleBusinessPost($payload);

    $field === null
        ? $response->assertSessionHasNoErrors()
        : $response->assertSessionHasErrors($field);
})->with([
    'new text only' => [['content' => 'New text'], null],
    'the call button' => [['metadata' => ['call_to_action' => 'CALL']], null],
    'no button' => [['metadata' => []], null],
    'a button without its link' => [['metadata' => ['call_to_action' => 'BOOK']], 'metadata.link'],
    'a thread' => [['children' => [['content' => 'More']]], 'children'],
]);

it('keeps the button link optional on other networks', function () {
    $threads = Account::factory()->for($this->space)->threads()->create();

    createGoogleBusinessPost([
        'account_id' => $threads->id,
        'social' => 'threads',
        'metadata' => ['link' => 'https://example.com'],
    ])->assertSessionHasNoErrors();
});
