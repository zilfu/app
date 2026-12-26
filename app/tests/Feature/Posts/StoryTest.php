<?php

use App\Enums\PostStatus;
use App\Enums\ScheduledCommentStatus;
use App\Jobs\PublishPost;
use App\Models\Account;
use App\Models\Media;
use App\Models\Post;
use App\Models\ScheduledComment;
use App\Models\Space;
use App\Services\Publishing\PublishManager;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('s3');

    $this->space = Space::factory()->create();
    $this->instagram = Account::factory()->for($this->space)->instagram()->create();
    $this->facebook = Account::factory()->for($this->space)->facebook()->create();
});

function storyFile(string $type = 'image', int $seconds = 30, string $name = 'story'): array
{
    $path = 'uploads/'.test()->space->user->id."/{$name}.".($type === 'image' ? 'jpg' : 'mp4');

    Storage::disk('s3')->put($path, $type === 'image' ? fakeJpeg(1080, 1920) : fakeMp4(1080, 1920, seconds: $seconds));

    return ['url' => Storage::disk('s3')->url($path), 'type' => $type];
}

function storyItem(Account $account, array $media, array $item = []): array
{
    return [
        'account_id' => $account->id,
        'social' => $account->social,
        'main' => ['media' => $media],
        'metadata' => ['post_type' => 'story'],
        ...$item,
    ];
}

function postItems(array $items, array $payload = []): Illuminate\Testing\TestResponse
{
    return test()->actingAs(test()->space->user)
        ->withCookie('space_id', (string) test()->space->id)
        ->post('/spaces/'.test()->space->id.'/posts', [
            'at' => now()->addHour()->getTimestampMs(),
            'space_id' => test()->space->id,
            'items' => $items,
            ...$payload,
        ]);
}

function putPost(Post $post, array $payload): Illuminate\Testing\TestResponse
{
    return test()->actingAs(test()->space->user)
        ->withCookie('space_id', (string) test()->space->id)
        ->put('/spaces/'.test()->space->id.'/posts/'.$post->id, $payload);
}

function storedPost(Account $account, array $attributes = [], int $files = 1): Post
{
    $post = Post::factory()->for(test()->space->user)->for($account)->create([
        'status' => PostStatus::Scheduled,
        'scheduled_at' => now()->addHour(),
        ...$attributes,
    ]);

    Media::factory()->count($files)->create([
        'post_id' => $post->id,
        'user_id' => $post->user_id,
        'width' => 1080,
        'height' => 1920,
    ]);

    return $post;
}

it('accepts a story without text on instagram and facebook', function () {
    $file = storyFile();

    postItems([storyItem($this->instagram, [$file]), storyItem($this->facebook, [$file])])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $posts = Post::query()->get();

    expect($posts)->toHaveCount(2)
        ->and($posts->every(fn (Post $post) => $post->isStory()))->toBeTrue()
        ->and($posts->first()->content)->toBe('');
});

it('does not hold the text of a story to the network limit, because it is not shown', function () {
    postItems([storyItem($this->instagram, [storyFile()], [
        'main' => ['content' => str_repeat('a', 2500), 'media' => [storyFile()]],
    ])])->assertSessionHasNoErrors();
});

it('still requires text for a normal post', function () {
    postItems([storyItem($this->instagram, [storyFile()], ['metadata' => []])])
        ->assertSessionHasErrors(['items.0.main.content' => 'Write something to post.']);
});

it('refuses a story that is not a single file', function (int $files, string $message) {
    $media = array_map(fn (int $index) => storyFile(name: "story-{$index}"), $files === 0 ? [] : range(1, $files));

    postItems([storyItem($this->facebook, $media)])
        ->assertSessionHasErrors(['items.0.social' => $message]);

    expect(Post::query()->count())->toBe(0);
})->with([
    'none' => [0, 'A Story needs an image or a video.'],
    'two' => [2, 'A Story takes one image or video. Remove the others, or publish this as a post.'],
]);

it('refuses a story that is a thread', function () {
    postItems([storyItem($this->facebook, [storyFile()], ['children' => [['content' => 'Part two']]])])
        ->assertSessionHasErrors(['items.0.social' => 'A Story cannot be a thread. Remove the extra parts, or publish this as a post.']);
});

it('refuses a story on a network that has none', function () {
    $threads = Account::factory()->for($this->space)->create(['social' => 'threads']);

    postItems([storyItem($threads, [storyFile()], ['main' => ['content' => 'Hello', 'media' => [storyFile()]]])])
        ->assertSessionHasErrors(['items.0.social' => 'Only Instagram and Facebook accounts can publish a Story.']);
});

it('keeps accepting any other post type, which is only stored', function () {
    $threads = Account::factory()->for($this->space)->create(['social' => 'threads']);

    postItems([[
        'account_id' => $threads->id,
        'social' => 'threads',
        'main' => ['content' => 'Hello'],
        'metadata' => ['post_type' => 'campaign'],
    ]])->assertSessionHasNoErrors();

    expect(Post::query()->first()->metadata['post_type'])->toBe('campaign');
});

it('refuses a story video longer than a minute, but not as a post', function () {
    postItems([storyItem($this->facebook, [storyFile('video', seconds: 90)])])
        ->assertSessionHasErrors(['media' => 'This video runs 90s; the maximum is 60s. Trim it and upload it again.']);

    $clip = storyFile('video', seconds: 90);

    postItems([storyItem($this->facebook, [$clip], ['main' => ['content' => 'Hello', 'media' => [$clip]], 'metadata' => []])])
        ->assertSessionHasNoErrors();
});

it('adds the follow-up comment to the posts and not to the stories', function () {
    $file = storyFile();

    postItems([
        storyItem($this->instagram, [$file]),
        storyItem($this->facebook, [$file], ['main' => ['content' => 'Hello', 'media' => [$file]], 'metadata' => []]),
    ], ['comment' => ['content' => 'Read more', 'delay_minutes' => 45]])->assertSessionHasNoErrors();

    expect(ScheduledComment::query()->pluck('account_id')->all())->toBe([$this->facebook->id]);
});

it('refuses a follow-up comment on a story', function () {
    $post = storedPost($this->instagram, ['metadata' => ['post_type' => 'story']]);

    $this->actingAs($this->space->user)
        ->postJson("/spaces/{$this->space->id}/posts/{$post->id}/comment", ['content' => 'Read more', 'delay_minutes' => 45])
        ->assertStatus(422)
        ->assertJsonPath('message', 'A Story cannot have a follow-up comment.');
});

it('turns a post into a story and cancels its comment', function () {
    $post = storedPost($this->instagram);
    $comment = ScheduledComment::factory()->create([
        'post_id' => $post->id,
        'account_id' => $post->account_id,
        'status' => ScheduledCommentStatus::Pending,
    ]);

    putPost($post, ['content' => '', 'metadata' => ['post_type' => 'story']])->assertSessionHasNoErrors();

    expect($post->fresh()->isStory())->toBeTrue()
        ->and($post->fresh()->content)->toBe('')
        ->and($comment->fresh()->status)->toBe(ScheduledCommentStatus::Cancelled);
});

it('refuses to turn a post into a story when its files do not fit', function () {
    putPost(storedPost($this->instagram, files: 2), ['metadata' => ['post_type' => 'story']])
        ->assertSessionHasErrors(['media' => 'A Story takes one image or video. Remove the others, or publish this as a post.']);

    $post = storedPost($this->facebook);
    $post->media()->update(['type' => 'video', 'mime' => 'video/mp4', 'name' => 'clip.mp4', 'metadata' => json_encode(['duration' => 90])]);

    putPost($post, ['metadata' => ['post_type' => 'story']])
        ->assertSessionHasErrors(['media' => 'clip.mp4 runs 90s; the maximum is 60s. Trim it and upload it again.']);
});

it('checks the files sent with an update against the limits of a story', function () {
    $post = storedPost($this->facebook, ['metadata' => ['post_type' => 'story']]);

    putPost($post, ['media' => [storyFile('video', seconds: 90)]])->assertSessionHasErrors('media');
    putPost($post, ['media' => []])->assertSessionHasErrors(['media' => 'A Story needs an image or a video.']);
});

it('checks the text again when a story becomes a post', function () {
    $post = storedPost($this->instagram, ['content' => str_repeat('a', 2500), 'metadata' => ['post_type' => 'story']]);

    putPost($post, ['metadata' => []])
        ->assertSessionHasErrors(['content' => 'Content for instagram cannot exceed 2200 characters.']);
});

it('reschedules an older post whose network has no stories, whatever its post type', function () {
    $threads = Account::factory()->for($this->space)->create(['social' => 'threads']);
    $post = storedPost($threads, ['metadata' => ['post_type' => 'story']]);

    putPost($post, ['at' => now()->addDay()->getTimestampMs(), 'is_draft' => false])->assertSessionHasNoErrors();

    expect($post->isStory())->toBeFalse()
        ->and(Post::query()->withoutStories()->pluck('id')->all())->toBe([$post->id]);
});

it('leaves stories out of the posts that are read back from the networks', function () {
    storedPost($this->instagram, ['metadata' => ['post_type' => 'story']]);
    $plain = storedPost($this->instagram, ['metadata' => null]);
    $other = storedPost($this->instagram, ['metadata' => ['post_type' => 'campaign']]);

    expect(Post::query()->withoutStories()->orderBy('id')->pluck('id')->all())->toBe([$plain->id, $other->id]);
});

it('publishes a portrait image as a story, which instagram refuses as a post', function () {
    Http::fake([
        'graph.instagram.com/v22.0/*/media' => Http::response(['id' => 'container']),
        'graph.instagram.com/v22.0/container*' => Http::response(['status_code' => 'FINISHED']),
        'graph.instagram.com/v22.0/*/media_publish' => Http::response(['id' => 'story-1']),
        'graph.instagram.com/v22.0/story-1*' => Http::response(['permalink' => 'https://instagram.com/stories/1']),
    ]);

    $story = storedPost($this->instagram, ['metadata' => ['post_type' => 'story']]);
    $comment = ScheduledComment::factory()->create([
        'post_id' => $story->id,
        'account_id' => $story->account_id,
        'status' => ScheduledCommentStatus::Pending,
    ]);

    (new PublishPost($story))->handle(app(PublishManager::class));

    expect($story->fresh()->status)->toBe(PostStatus::Published)
        ->and($story->fresh()->metadata)->toMatchArray(['post_type' => 'story', 'platform_id' => 'story-1'])
        ->and($comment->fresh()->status)->toBe(ScheduledCommentStatus::Skipped);
});
