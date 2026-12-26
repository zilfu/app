<?php

use App\Services\Media\ImageResizer;
use Illuminate\Support\Facades\Log;
use Intervention\Image\Laravel\Facades\Image;

it('leaves an image that already fits alone', function () {
    $bytes = jpegOf(800, 600);

    expect((new ImageResizer)->fit($bytes, 5 * 1024 * 1024, 1440))->toBeNull();
});

it('re-encodes an image that already fits when it is asked to', function () {
    $png = Image::create(1024, 1024)->fill('#4488cc')->toPng()->toString();

    $fitted = (new ImageResizer)->fit($png, 8 * 1024 * 1024, 1440, force: true);

    expect($fitted)->not->toBeNull()
        ->and($fitted['width'])->toBe(1024)
        ->and($fitted['height'])->toBe(1024)
        ->and($fitted['contents'])->toStartWith("\xFF\xD8\xFF");
});

it('lands transparency on white rather than black', function () {
    $transparent = Image::create(20, 20)->toPng()->toString();

    $fitted = (new ImageResizer)->fit($transparent, 8 * 1024 * 1024, 1440, force: true);

    expect(Image::read($fitted['contents'])->pickColor(10, 10)->toHex())->toBe('ffffff');
});

it('scales an over-wide image down to the target width', function () {
    $fitted = (new ImageResizer)->fit(jpegOf(3000, 2000), 5 * 1024 * 1024, 1440);

    expect($fitted['width'])->toBe(1440)
        ->and($fitted['height'])->toBe(960);
});

it('keeps the aspect ratio when it scales', function () {
    $fitted = (new ImageResizer)->fit(jpegOf(4283, 6425), 5 * 1024 * 1024, 1440);

    expect($fitted['width'] / $fitted['height'])
        ->toBeGreaterThan(0.66)
        ->toBeLessThan(0.67);
});

it('leaves an image inside the pixel budget alone', function () {
    expect((new ImageResizer)->fit(jpegOf(3000, 2000), 5 * 1024 * 1024, null, 10_000_000))->toBeNull();
});

it('scales a frame over the pixel budget under it', function () {
    $fitted = (new ImageResizer)->fit(jpegOf(3000, 2000), 5 * 1024 * 1024, null, 1_000_000);

    expect($fitted['width'] * $fitted['height'])->toBeLessThanOrEqual(1_000_000)
        ->and($fitted['width'] / $fitted['height'])->toBeGreaterThan(1.49)
        ->and($fitted['width'] / $fitted['height'])->toBeLessThan(1.51);
});

it('meets a pixel budget without assuming a shape', function () {
    $fitted = (new ImageResizer)->fit(jpegOf(2000, 3000), 5 * 1024 * 1024, null, 1_000_000);

    expect($fitted['width'] * $fitted['height'])->toBeLessThanOrEqual(1_000_000)
        ->and($fitted['height'])->toBeGreaterThan($fitted['width']);
});

it('takes the tighter of a width cap and a pixel budget', function () {
    $narrow = (new ImageResizer)->fit(jpegOf(3000, 2000), 5 * 1024 * 1024, 800, 1_000_000);

    expect($narrow['width'])->toBe(800);
});

it('keeps shrinking until the file is under the weight limit', function () {
    $original = jpegOf(4000, 3000);
    $target = (int) (strlen($original) / 4);

    $fitted = (new ImageResizer)->fit($original, $target);

    expect(strlen($fitted['contents']))->toBeLessThanOrEqual($target);
});

/**
 * No JPEG can be this small, because its tables alone take more.
 */
it('gives up rather than return an encode still over the limit', function () {
    Log::spy();

    expect((new ImageResizer)->fit(jpegOf(800, 600), 500))->toBeNull();

    Log::shouldHaveReceived('warning')
        ->withArgs(fn (string $message, array $context) => str_contains($message, 'could not fit')
            && $context['max_bytes'] === 500
            && $context['encoded_bytes'] > 500)
        ->once();
});

it('fits an image that is heavy but not wide', function () {
    $original = jpegOf(1200, 1200);

    $fitted = (new ImageResizer)->fit($original, (int) (strlen($original) / 2), 1440);

    expect($fitted)->not->toBeNull()
        ->and(strlen($fitted['contents']))->toBeLessThan(strlen($original));
});

it('bakes an EXIF quarter turn into the pixels', function () {
    $upright = Image::create(400, 200)->fill('#4488cc')->toJpeg()->toString();
    $rotated = substr($upright, 0, 2).exifApp1(orientation: 6).substr($upright, 2);

    $fitted = (new ImageResizer)->fit($rotated, 10 * 1024 * 1024, 100);

    expect($fitted['width'])->toBe(100)
        ->and($fitted['height'])->toBe(200);
});

/**
 * Stored as 1000x3000 and displayed as 3000x1000.
 *
 * Without auto-orientation in the driver, only the resizer can rotate the
 * image.
 */
it('caps a rotated image on the width it is displayed at', function () {
    config(['image.options.autoOrientation' => false]);
    app()->forgetInstance('image');

    $upright = jpegOf(1000, 3000);
    $rotated = substr($upright, 0, 2).exifApp1(orientation: 6).substr($upright, 2);

    $fitted = (new ImageResizer)->fit($rotated, 10 * 1024 * 1024, 1440);

    expect($fitted)->not->toBeNull()
        ->and($fitted['width'])->toBe(1440);

    $published = Image::read($fitted['contents']);

    expect($published->width())->toBe(1440)
        ->and($published->height())->toBe(480);
});
