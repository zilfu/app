<?php

use App\Http\Middleware\ValidatePostSize;
use App\Models\Media;
use App\Models\Space;
use App\Models\User;
use Illuminate\Http\Exceptions\PostTooLargeException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * Keep media on this server, as with MEDIA_DISK=public.
 */
beforeEach(function () {
    config(['filesystems.media' => 'public']);
    Storage::fake('public', ['url' => 'http://localhost/storage']);
    Bus::fake();
});

/** @return array{upload_url: string, url: string, path: string} */
function signUpload(User $user, string $mime = 'image/jpeg'): array
{
    return test()->actingAs($user)->postJson('/api/media/sign', ['mime' => $mime])->assertOk()->json();
}

function putUpload(string $url, string $body, ?int $length = null)
{
    auth()->forgetGuards();

    return test()->call('PUT', $url, server: [
        'CONTENT_TYPE' => 'image/jpeg',
        'HTTP_CONTENT_LENGTH' => (string) ($length ?? strlen($body)),
    ], content: $body);
}

it('takes an upload on its own signed address and files it in the library', function () {
    $space = Space::factory()->create();
    $upload = signUpload($space->user);
    $file = fakeJpeg(1080, 1080);

    expect($upload['upload_url'])->toStartWith('http://localhost/media-uploads/uploads/')
        ->and($upload['url'])->toBe('http://localhost/storage/'.$upload['path']);

    putUpload($upload['upload_url'], $file)->assertNoContent();
    expect(Storage::disk('public')->get($upload['path']))->toBe($file);

    $this->actingAs($space->user)
        ->postJson("/api/spaces/{$space->id}/media", ['url' => $upload['url'], 'type' => 'image', 'mime' => 'image/jpeg'])
        ->assertCreated()
        ->assertJsonPath('data.width', 1080);

    $media = Media::sole();
    expect($media->disk)->toBe('public')
        ->and($media->url)->toBe('http://localhost/storage/'.$media->path);
    Storage::disk('public')->assertExists($media->path)->assertMissing($upload['path']);
});

it('refuses an address that is unsigned, expired or changed', function () {
    $upload = signUpload(User::factory()->create());

    putUpload(strtok($upload['upload_url'], '?'), 'x')->assertForbidden();
    putUpload(str_replace('.jpg', '.png', $upload['upload_url']), 'x')->assertForbidden();

    $this->travel(16)->minutes();
    putUpload($upload['upload_url'], 'x')->assertForbidden();

    expect(Storage::disk('public')->allFiles())->toBe([]);
});

it('refuses a file over the limit before it reads it', function () {
    config(['media.limits.upload.image' => 10]);

    putUpload(signUpload(User::factory()->create())['upload_url'], str_repeat('x', 11))->assertStatus(413);

    expect(Storage::disk('public')->allFiles())->toBe([]);
});

it('keeps nothing of an upload that was cut off', function () {
    putUpload(signUpload(User::factory()->create())['upload_url'], 'half', length: 8)->assertBadRequest();

    expect(Storage::disk('public')->allFiles())->toBe([]);
});

it('lets only media uploads past the post size limit', function () {
    $send = fn (string $method, string $path) => (new ValidatePostSize)->handle(
        Request::create($path, $method, server: ['CONTENT_LENGTH' => PHP_INT_MAX]),
        fn () => 'passed',
    );

    expect($send('PUT', '/media-uploads/uploads/1/a.mp4'))->toBe('passed')
        ->and(fn () => $send('POST', '/media-uploads/uploads/1/a.mp4'))->toThrow(PostTooLargeException::class)
        ->and(fn () => $send('PUT', '/api/spaces/1/posts/1'))->toThrow(PostTooLargeException::class);
});

it('gives the browser the address media is served from', function () {
    config(['filesystems.disks.public.url' => 'https://social.example.com/storage']);

    $this->get('/signin')->assertInertia(fn (Assert $page) => $page
        ->where('media.host', 'https://social.example.com/storage'));
});

it('holds a PDF to its own upload limit', function () {
    config(['media.limits.upload.document' => 10]);

    putUpload(signUpload(User::factory()->create(), 'application/pdf')['upload_url'], str_repeat('x', 11))->assertStatus(413);
});
