<?php

use App\Http\Requests\Posts\CreatePostsRules;
use App\Http\Requests\Posts\UpdatePostRules;
use App\Models\Account;
use App\Models\Post;
use Illuminate\Support\Facades\Validator;

function blueskyMediaItems(string $types): array
{
    return array_map(fn (string $type) => ['url' => 'https://example.com/file', 'type' => $type], explode(' ', $types));
}

/**
 * Get the errors on the files, when creating a post and when updating one.
 *
 * @return array{create: string, create_reply: string, update: string, update_reply: string}
 */
function mediaErrors(string $social, string $types): array
{
    $media = blueskyMediaItems($types);
    $post = Post::factory()->for(Account::factory()->state(['social' => $social]))->create();
    $update = ['media' => $media, 'children' => [['content' => 'Reply', 'media' => $media]]];

    $created = Validator::make(['items' => [[
        'social' => $social,
        'main' => ['content' => 'Post', 'media' => $media],
        'children' => [['content' => 'Reply', 'media' => $media]],
    ]]], CreatePostsRules::rules())->errors();

    $updated = Validator::make($update, UpdatePostRules::rules($post, $update))->errors();

    return [
        'create' => $created->first('items.0.main.media'),
        'create_reply' => $created->first('items.0.children.0.media'),
        'update' => $updated->first('media'),
        'update_reply' => $updated->first('children.0.media'),
    ];
}

it('accepts the files that Bluesky shows together', function (string $types) {
    expect(array_filter(mediaErrors('bluesky', $types)))->toBe([]);
})->with(['image', 'video', implode(' ', array_fill(0, 10, 'image'))]);

it('refuses the files that Bluesky cannot show together', function (string $types, string $message) {
    expect(array_unique(array_values(mediaErrors('bluesky', $types))))->toBe([$message]);
})->with([
    'a video and an image' => ['video image', 'A Bluesky post takes one video or up to 10 images, not both. Remove the other files, or take the Bluesky account off this post.'],
    'two videos' => ['video video', 'A Bluesky post takes one video or up to 10 images, not both. Remove the other files, or take the Bluesky account off this post.'],
    'eleven images' => [implode(' ', array_fill(0, 11, 'image')), 'A Bluesky post takes up to 10 images. Remove some, or take the Bluesky account off this post.'],
]);

it('leaves the other networks alone', function () {
    expect(array_filter(mediaErrors('threads', 'video image')))->toBe([]);
});
