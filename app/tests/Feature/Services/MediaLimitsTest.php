<?php

use App\Enums\MediaType;
use App\Models\Media;
use App\Services\Media\MediaLimits;
use Illuminate\Validation\ValidationException;

function limitedMedia(array $attributes = []): Media
{
    return new Media([
        'type' => MediaType::Image,
        'mime' => 'image/jpeg',
        'name' => null,
        'width' => 1080,
        'height' => 1080,
        'size' => 1024,
        ...$attributes,
    ]);
}

it('passes an asset within every limit', function () {
    expect(app(MediaLimits::class)->violation(limitedMedia()))->toBeNull();
});

it('names the file it is complaining about', function () {
    $violation = app(MediaLimits::class)->violation(
        limitedMedia(['name' => 'sunset.jpg', 'width' => 9000, 'height' => 8000]),
    );

    expect($violation)->toBe(
        'sunset.jpg is 9000×8000px (72MP), which is more than we can process; the maximum is 60MP. Resize it before uploading.',
    );
});

it('passes an image far wider than any network displays', function () {
    expect(app(MediaLimits::class)->violation(limitedMedia(['width' => 4283, 'height' => 6425])))
        ->toBeNull();
});

it('passes the picture an iPhone takes', function () {
    expect(app(MediaLimits::class)->violation(limitedMedia(['width' => 6048, 'height' => 8064])))
        ->toBeNull();
});

it('rejects a video wider than the limit', function () {
    $media = limitedMedia([
        'type' => MediaType::Video,
        'mime' => 'video/mp4',
        'width' => 3840,
        'height' => 2160,
    ]);

    expect(app(MediaLimits::class)->violation($media))->toBe(
        'This video is 3840px wide; the maximum is 1920px. Export it narrower and upload it again.',
    );
});

it('passes a vertical video taller than the width limit', function () {
    $media = limitedMedia([
        'type' => MediaType::Video,
        'mime' => 'video/mp4',
        'width' => 1080,
        'height' => 2340,
    ]);

    expect(app(MediaLimits::class)->violation($media))->toBeNull();
});

it('rejects an oversized image', function () {
    config(['media.limits.image.max_bytes' => 1024]);

    expect(app(MediaLimits::class)->violation(limitedMedia(['size' => 2048])))
        ->toContain('the maximum is');
});

it('rejects an image it could not measure', function () {
    expect(app(MediaLimits::class)->violation(limitedMedia(['width' => 0, 'height' => 0])))
        ->toContain('could not be read as an image');
});

it('lets an unmeasured video through', function () {
    $media = limitedMedia(['type' => MediaType::Video, 'mime' => 'video/mp4', 'width' => 0, 'height' => 0]);

    expect(app(MediaLimits::class)->violation($media))->toBeNull();
});

it('rejects a video running longer than the limit', function () {
    config(['media.limits.video.max_duration' => 60]);

    $media = limitedMedia([
        'type' => MediaType::Video,
        'mime' => 'video/mp4',
        'metadata' => ['duration' => 90.0],
    ]);

    expect(app(MediaLimits::class)->violation($media))->toContain('runs 90s; the maximum is 60s');
});

it('rejects a file type the platforms do not take', function () {
    expect(app(MediaLimits::class)->violation(limitedMedia(['mime' => 'image/gif'])))->toBe(
        'This image is a image/gif file, which the platforms do not accept. Use JPEG, PNG, WebP, MP4 or PDF.',
    );

    expect(app(MediaLimits::class)->violation(limitedMedia(['mime' => 'application/zip'])))
        ->toContain('application/zip');
});

it('ignores an asset whose type was never recorded', function () {
    expect(app(MediaLimits::class)->violation(limitedMedia(['mime' => null])))->toBeNull();
    expect(app(MediaLimits::class)->violation(limitedMedia(['mime' => ''])))->toBeNull();
});

it('ignores an asset that was never measured', function () {
    $media = limitedMedia(['width' => null, 'height' => null, 'size' => null]);

    expect(app(MediaLimits::class)->violation($media))->toBeNull();
});

it('judges against the configured numbers rather than a shared payload', function () {
    $limits = app(MediaLimits::class);
    $image = limitedMedia(['width' => 2000, 'height' => 2000]);

    config(['media.limits.image.max_pixels' => 1_000_000]);

    expect($limits->violation($image))->toBe(
        'This image is 2000×2000px (4MP), which is more than we can process; the maximum is 1MP. Resize it before uploading.',
    );

    config(['media.limits.image.max_pixels' => 16_000_000]);

    expect($limits->violation($image))->toBeNull();

    config(['media.limits.video.max_width' => 1280]);

    $video = limitedMedia(['type' => MediaType::Video, 'mime' => 'video/mp4', 'width' => 1920, 'height' => 1080]);

    expect($limits->violation($video))->toBe(
        'This video is 1920px wide; the maximum is 1280px. Export it narrower and upload it again.',
    );
});

it('shares the configured limits with the client', function () {
    expect(app(MediaLimits::class)->toArray())->toBe([
        'mimes' => array_values((array) config('media.limits.mimes')),
        'upload' => [
            'image' => (int) config('media.limits.upload.image'),
            'video' => (int) config('media.limits.upload.video'),
            'document' => (int) config('media.limits.upload.document'),
        ],
        'image' => [
            'max_bytes' => (int) config('media.limits.image.max_bytes'),
            'max_pixels' => (int) config('media.limits.image.max_pixels'),
        ],
        'video' => [
            'max_bytes' => (int) config('media.limits.video.max_bytes'),
            'max_width' => (int) config('media.limits.video.max_width'),
            'max_duration' => (int) config('media.limits.video.max_duration'),
        ],
        'video_overrides' => config('media.publish_video'),
        'documents' => ['linkedin' => ['max_bytes' => 100 * 1024 * 1024]],
        'image_shapes' => ['instagram' => ['min_aspect' => 0.8, 'max_aspect' => 1.91]],
    ]);
});

function limitedVideo(float $duration, array $attributes = []): Media
{
    return limitedMedia([
        'type' => MediaType::Video,
        'mime' => 'video/mp4',
        'name' => 'clip.mp4',
        'width' => 1080,
        'height' => 1920,
        'metadata' => ['duration' => $duration],
        ...$attributes,
    ]);
}

it('holds a video to the longest each network takes', function (string $social, int $longest, string $label) {
    $limits = app(MediaLimits::class);

    expect($limits->violation(limitedVideo($longest), $social))->toBeNull()
        ->and($limits->violation(limitedVideo($longest + 0.2), $social))
        ->toBe("clip.mp4 runs {$label} 1s; the maximum is {$label}. Trim it and upload it again.");
})->with([
    'instagram' => ['instagram', 900, '15 min'],
    'threads' => ['threads', 300, '5 min'],
    'facebook' => ['facebook', 1200, '20 min'],
    'x' => ['x', 1200, '20 min'],
    'linkedin' => ['linkedin', 1200, '20 min'],
    'tiktok' => ['tiktok', 600, '10 min'],
    'pinterest' => ['pinterest', 300, '5 min'],
    'youtube' => ['youtube', 900, '15 min'],
]);

it('holds a video to the largest file each network takes', function (string $social, int $megabytes) {
    $limits = app(MediaLimits::class);
    $bytes = $megabytes * 1024 * 1024;

    expect($limits->violation(limitedVideo(30, ['size' => $bytes]), $social))->toBeNull()
        ->and($limits->violation(limitedVideo(30, ['size' => $bytes + 1024 * 1024]), $social))
        ->toContain("the maximum is {$megabytes}MB");
})->with([
    'instagram' => ['instagram', 300],
    'linkedin' => ['linkedin', 500],
]);

it('holds a video in an instagram carousel to a minute', function () {
    $limits = app(MediaLimits::class);

    expect($limits->violation(limitedVideo(60), 'instagram', inCarousel: true))->toBeNull()
        ->and($limits->violation(limitedVideo(90), 'instagram', inCarousel: true))
        ->toBe('clip.mp4 runs 90s; the maximum in a carousel is 60s. Trim it and upload it again.')
        ->and($limits->violation(limitedVideo(90), 'instagram'))->toBeNull()
        ->and($limits->violation(limitedVideo(90), 'threads', inCarousel: true))->toBeNull();
});

it('still holds a youtube video to the limits nobody raised', function () {
    $tooWide = limitedMedia([
        'type' => MediaType::Video,
        'mime' => 'video/mp4',
        'name' => 'wide.mp4',
        'width' => 3840,
        'height' => 2160,
        'metadata' => ['duration' => 20.0],
    ]);

    expect(app(MediaLimits::class)->violation($tooWide, 'youtube'))->not->toBeNull();
});

it('throws on the first asset that cannot be published', function () {
    expect(fn () => app(MediaLimits::class)->assert([
        limitedMedia(),
        limitedMedia(['name' => 'huge.jpg', 'width' => 9000, 'height' => 9000]),
    ]))->toThrow(ValidationException::class, 'huge.jpg');
});

it('refuses an image taller than the network takes', function () {
    $portrait = limitedMedia(['name' => 'portrait.jpg', 'width' => 1080, 'height' => 1620]);

    expect(app(MediaLimits::class)->shapeViolation($portrait, 'instagram'))->toBe(
        'portrait.jpg is 1080×1620px (0.67:1), which Instagram does not accept: it takes between 0.8:1 and 1.91:1. Crop it and upload it again.',
    );
});

it('refuses an image wider than the network takes', function () {
    $pano = limitedMedia(['name' => 'pano.jpg', 'width' => 3000, 'height' => 1000]);

    expect(app(MediaLimits::class)->shapeViolation($pano, 'instagram'))
        ->toContain('pano.jpg is 3000×1000px (3:1)');
});

it('passes an image sitting exactly on a bound', function () {
    $limits = app(MediaLimits::class);

    expect($limits->shapeViolation(limitedMedia(['width' => 1080, 'height' => 1350]), 'instagram'))
        ->toBeNull()
        ->and($limits->shapeViolation(limitedMedia(['width' => 1910, 'height' => 1000]), 'instagram'))
        ->toBeNull();
});

it('leaves the shape alone for a network that states no bounds', function () {
    $portrait = limitedMedia(['name' => 'portrait.jpg', 'width' => 1080, 'height' => 1620]);
    $limits = app(MediaLimits::class);

    expect($limits->shapeViolation($portrait, 'linkedin'))->toBeNull()
        ->and($limits->shapeViolation($portrait))->toBeNull()
        ->and($limits->violation($portrait, 'instagram'))->toBeNull();
});

it('leaves a vertical video alone', function () {
    $reel = limitedMedia([
        'type' => MediaType::Video,
        'mime' => 'video/mp4',
        'name' => 'reel.mp4',
        'width' => 1080,
        'height' => 1920,
        'metadata' => ['duration' => 20.0],
    ]);

    expect(app(MediaLimits::class)->shapeViolation($reel, 'instagram'))->toBeNull();
});

it('leaves an unmeasured image alone', function () {
    $limits = app(MediaLimits::class);

    expect($limits->shapeViolation(limitedMedia(['width' => null, 'height' => null]), 'instagram'))
        ->toBeNull()
        ->and($limits->shapeViolation(limitedMedia(['width' => 0, 'height' => 0]), 'instagram'))
        ->toBeNull();
});

it('shares the shape rules with the composer', function () {
    expect(app(MediaLimits::class)->toArray()['image_shapes'])
        ->toBe(['instagram' => ['min_aspect' => 0.8, 'max_aspect' => 1.91]]);
});

it('passes a lone PDF for LinkedIn, and while no network is known', function () {
    $limits = app(MediaLimits::class);
    $pdf = Media::factory()->document()->make();

    expect($limits->violation($pdf, 'linkedin'))->toBeNull()
        ->and($limits->violation($pdf))->toBeNull()
        ->and($limits->shapeViolation($pdf, 'instagram'))->toBeNull();
});

it('refuses a PDF on the networks that take none', function (string $social) {
    expect(app(MediaLimits::class)->violation(Media::factory()->document()->make(), $social))->toBe(
        'deck.pdf is a PDF, which only LinkedIn can publish. Remove the file, or take the other networks off this post.',
    );
})->with(['instagram', 'instagram_story', 'facebook', 'threads', 'x', 'tiktok', 'pinterest', 'youtube']);

it('refuses a PDF next to other files', function () {
    expect(app(MediaLimits::class)->violation(Media::factory()->document()->make(), 'linkedin', inCarousel: true))->toBe(
        'deck.pdf is a PDF, which must be the only file in a post. Remove the other files.',
    );
});

it('refuses a PDF heavier than LinkedIn takes', function () {
    $pdf = Media::factory()->document()->make(['size' => 101 * 1024 * 1024]);

    expect(app(MediaLimits::class)->violation($pdf, 'linkedin'))->toBe(
        'deck.pdf is 101MB; the maximum is 100MB. Compress it and upload it again.',
    );
});
