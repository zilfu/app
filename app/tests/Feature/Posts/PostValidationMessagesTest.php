<?php

use App\Models\Account;
use App\Models\Post;
use App\Models\Space;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('s3');

    $this->space = Space::factory()->create();
    $this->account = Account::factory()->for($this->space)->create(['social' => 'pinterest']);

    $path = "uploads/{$this->space->user->id}/pin.jpg";
    Storage::disk('s3')->put($path, fakeJpeg(1000, 1500));
    $this->imageUrl = Storage::disk('s3')->url($path);
});

function createPin(array $metadata): Illuminate\Testing\TestResponse
{
    return test()->actingAs(test()->space->user)
        ->withCookie('space_id', (string) test()->space->id)
        ->postJson('/spaces/'.test()->space->id.'/posts', [
            'at' => now()->addHour()->getTimestampMs(),
            'is_draft' => false,
            'space_id' => test()->space->id,
            'items' => [[
                'account_id' => test()->account->id,
                'social' => 'pinterest',
                'main' => [
                    'content' => 'Winter menu is live.',
                    'media' => [['url' => test()->imageUrl, 'type' => 'image']],
                ],
                'metadata' => ['board_id' => 'board-1', ...$metadata],
            ]],
        ]);
}

it('words a bad link in a sentence the writer can act on when creating', function () {
    createPin(['link' => 'example.com'])
        ->assertStatus(422)
        ->assertJsonValidationErrors([
            'items.0.metadata.link' => 'The link must be a full URL, starting with https://.',
        ]);
});

it('words a bad link the same way when saving an existing post', function () {
    $post = Post::factory()
        ->for($this->space->user)
        ->for($this->account)
        ->create([
            'status' => App\Enums\PostStatus::Scheduled,
            'scheduled_at' => now()->addHour(),
        ]);

    $this->actingAs($this->space->user)
        ->withCookie('space_id', (string) $this->space->id)
        ->putJson("/spaces/{$this->space->id}/posts/{$post->id}", [
            'metadata' => ['link' => 'example.com'],
        ])
        ->assertStatus(422)
        ->assertJsonValidationErrors([
            'metadata.link' => 'The link must be a full URL, starting with https://.',
        ]);
});

it('accepts a full URL', function () {
    createPin(['link' => 'https://example.com/winter'])->assertRedirect();
});
