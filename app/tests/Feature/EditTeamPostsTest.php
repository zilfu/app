<?php

use App\Enums\OrganizationRole;
use App\Enums\PostStatus;
use App\Enums\ScheduledCommentStatus;
use App\Jobs\PublishPost;
use App\Mcp\Servers\SocialMediaServer;
use App\Mcp\Tools\Posts\UpdatePostTool;
use App\Models\Account;
use App\Models\Media;
use App\Models\Post;
use App\Models\Space;
use App\Models\User;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    $this->owner = User::factory()->gifted()->create();
    $this->space = Space::factory()->for($this->owner)->create();
    $this->account = Account::factory()->threads()->for($this->space)->create();

    $member = function (OrganizationRole $role): User {
        $user = User::factory()->create();
        $this->space->members()->attach($user->id, [
            'permissions' => $role->permissionValues(),
            'joined_at' => now(),
        ]);

        return $user;
    };

    $this->writer = $member(OrganizationRole::Creator);
    $this->manager = $member(OrganizationRole::Manager);
    $this->publisher = $member(OrganizationRole::Publisher);
});

it('lets an owner and a manager edit a post someone else wrote', function (string $who, PostStatus $status) {
    $post = Post::factory()->for($this->writer)->for($this->account)->create(['status' => $status]);
    $child = Post::factory()->for($this->writer)->for($this->account)->create(['status' => $status, 'parent_id' => $post->id]);

    $this->actingAs($this->{$who})
        ->putJson("/api/spaces/{$this->space->id}/posts/{$post->id}", [
            'content' => 'Fixed the typo',
            'children' => [['content' => 'A new reply']],
        ])
        ->assertSuccessful();

    expect($post->refresh()->content)->toBe('Fixed the typo')
        // It stays the writer's post, replies included.
        ->and($post->user_id)->toBe($this->writer->id)
        ->and($post->children()->pluck('user_id', 'content')->all())->toBe(['A new reply' => $this->writer->id])
        ->and($child->fresh())->toBeNull();
})->with(['owner', 'manager'])->with([PostStatus::Draft, PostStatus::Scheduled, PostStatus::Error]);

it('keeps everyone else to their own posts', function () {
    $post = Post::factory()->for($this->writer)->for($this->account)->create(['content' => 'Before']);

    $this->actingAs($this->publisher)
        ->putJson("/api/spaces/{$this->space->id}/posts/{$post->id}", ['content' => 'After'])
        ->assertForbidden();

    expect($post->refresh()->content)->toBe('Before');
});

it('keeps a published post and one waiting for approval locked', function (PostStatus $status) {
    $post = Post::factory()->for($this->writer)->for($this->account)->create(['status' => $status]);

    $this->actingAs($this->owner)
        ->putJson("/api/spaces/{$this->space->id}/posts/{$post->id}", ['content' => 'After'])
        ->assertForbidden();
})->with([PostStatus::Published, PostStatus::Processing, PostStatus::PendingApproval]);

it('keeps the media the writer uploaded, and lets the writer keep what a manager added', function () {
    Storage::fake('public');
    config(['filesystems.media' => 'public']);

    $post = Post::factory()->for($this->writer)->for($this->account)->create(['status' => PostStatus::Draft]);
    $image = fn (User $by, array $attributes = []) => Media::factory()->create([
        'user_id' => $by->id,
        'disk' => 'public',
        'width' => 1080,
        'height' => 1080,
        ...$attributes,
    ]);
    $first = $image($this->writer, ['post_id' => $post->id, 'path' => 'media/first.jpg']);
    $second = $image($this->manager, ['space_id' => $this->space->id, 'path' => 'media/second.jpg']);
    $url = "/api/spaces/{$this->space->id}/posts/{$post->id}";
    $item = fn (Media $media) => ['url' => Storage::disk('public')->url($media->path), 'type' => 'image'];

    $this->actingAs($this->manager)->putJson($url, ['media' => [$item($first), $item($second)]])->assertSuccessful();
    expect($post->media()->pluck('path')->all())->toBe(['media/first.jpg', 'media/second.jpg']);

    $this->actingAs($this->writer)->putJson($url, ['media' => [$item($second)]])->assertSuccessful();
    expect($post->media()->pluck('path')->all())->toBe(['media/second.jpg']);
});

it('refuses media from a post the user is not editing', function () {
    Storage::fake('public');
    config(['filesystems.media' => 'public']);

    $post = Post::factory()->for($this->writer)->for($this->account)->create(['status' => PostStatus::Draft]);
    $other = Post::factory()->for($this->owner)->for($this->account)->create();
    $media = Media::factory()->create(['user_id' => $this->owner->id, 'post_id' => $other->id, 'disk' => 'public', 'path' => 'media/other.jpg']);

    $this->actingAs($this->writer)
        ->putJson("/api/spaces/{$this->space->id}/posts/{$post->id}", [
            'media' => [['url' => Storage::disk('public')->url($media->path), 'type' => 'image']],
        ])
        ->assertJsonValidationErrors('media');
});

it('lets a manager retry a post someone else wrote, but not a publisher', function () {
    Queue::fake();
    $post = Post::factory()->error()->for($this->writer)->for($this->account)->create();
    $url = "/api/spaces/{$this->space->id}/posts/{$post->id}/retry";

    $this->actingAs($this->publisher)->postJson($url)->assertForbidden();
    $this->actingAs($this->manager)->postJson($url)->assertSuccessful();

    Queue::assertPushed(PublishPost::class);
});

it('lets a manager add, change and cancel the follow-up comment', function () {
    $post = Post::factory()->for($this->writer)->for($this->account)->create();

    $this->actingAs($this->manager)
        ->postJson("/api/spaces/{$this->space->id}/posts/{$post->id}/comment", ['content' => 'Link', 'delay_minutes' => 5])
        ->assertSuccessful();

    $comment = $post->scheduledComments()->sole();
    $comment->update(['user_id' => $this->writer->id]);
    $url = "/api/spaces/{$this->space->id}/comments/{$comment->id}";

    $this->actingAs($this->publisher)->putJson($url, ['content' => 'No'])->assertForbidden();
    $this->actingAs($this->manager)->putJson($url, ['content' => 'Better link'])->assertSuccessful();
    expect($comment->refresh()->content)->toBe('Better link');

    $this->actingAs($this->publisher)->deleteJson($url)->assertForbidden();
    $this->actingAs($this->manager)->deleteJson($url)->assertSuccessful();
    expect($comment->refresh()->status)->toBe(ScheduledCommentStatus::Cancelled);
});

it('lets the assistant of a manager change a post someone else wrote', function () {
    $post = Post::factory()->for($this->writer)->for($this->account)->create(['content' => 'Before']);

    SocialMediaServer::actingAs($this->manager)
        ->tool(UpdatePostTool::class, ['space_id' => $this->space->id, 'post_id' => $post->id, 'content' => 'After'])
        ->assertOk();

    expect($post->refresh()->content)->toBe('After');
});
