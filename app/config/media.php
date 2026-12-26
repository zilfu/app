<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Cloudflare Image Transformations
    |--------------------------------------------------------------------------
    |
    | Whether images are resized by Cloudflare. This requires the
    | "Transformations" feature on the zone that serves the media host.
    |
    */

    'transform' => [
        'enabled' => env('CF_IMAGE_TRANSFORM', false),
    ],

    /*
    |--------------------------------------------------------------------------
    | Upload Limits
    |--------------------------------------------------------------------------
    |
    | What we can process, for images, and what the networks accept, for videos.
    | Images are resized for each network when they are published, but videos
    | can't be.
    |
    | Decoding an image takes memory for each pixel, outside of PHP's memory
    | limit, so only raise `max_pixels` along with the memory of the queue
    | workers. It covers the largest photos that phones take.
    |
    | The width of videos comes from Threads (1920 pixels), and their size and
    | duration come from X (512 MB and 140 seconds). Verified in August 2026.
    |
    */

    'limits' => [

        // The size above which a file is refused outright. It exceeds the
        // publishing limits on purpose, so users can see their file and why it
        // can't be published.
        'upload' => [
            'image' => (int) env('MEDIA_UPLOAD_IMAGE_MAX_BYTES', 100 * 1024 * 1024),
            'video' => (int) env('MEDIA_UPLOAD_VIDEO_MAX_BYTES', 2 * 1024 * 1024 * 1024),
        ],

        'mimes' => [
            'image/jpeg',
            'image/png',
            'image/webp',
            'video/mp4',
            'video/quicktime',
        ],

        'image' => [
            'max_bytes' => (int) env('MEDIA_IMAGE_MAX_BYTES', 32 * 1024 * 1024),
            'max_pixels' => (int) env('MEDIA_IMAGE_MAX_PIXELS', 60_000_000),
        ],

        'video' => [
            'max_bytes' => (int) env('MEDIA_VIDEO_MAX_BYTES', 512 * 1024 * 1024),
            'max_width' => (int) env('MEDIA_VIDEO_MAX_WIDTH', 1920),
            'max_duration' => (int) env('MEDIA_VIDEO_MAX_DURATION', 140),
        ],

    ],

    /*
    |--------------------------------------------------------------------------
    | Per-network Publish Targets
    |--------------------------------------------------------------------------
    |
    | What each network accepts for images. An image that exceeds these limits,
    | or has another format, is published as a resized JPEG copy. A missing
    | network has no limits, and one without `mimes` is never converted.
    |
    | LinkedIn limits the total number of pixels instead of the width, and
    | TikTok recommends 1080p for photos. Verified in August 2026.
    |
    | https://developers.tiktok.com/docs/en/content-posting-api-media-transfer-guide
    |
    */

    'publish' => [
        'instagram' => ['max_bytes' => 8 * 1024 * 1024, 'max_width' => 1440, 'mimes' => ['image/jpeg']],
        'threads' => ['max_bytes' => 8 * 1024 * 1024, 'max_width' => 1440, 'mimes' => ['image/jpeg', 'image/png']],
        'facebook' => ['max_bytes' => 10 * 1024 * 1024, 'max_width' => null],
        'x' => ['max_bytes' => 5 * 1024 * 1024, 'max_width' => null],
        'linkedin' => ['max_bytes' => 5 * 1024 * 1024, 'max_width' => null, 'max_pixels' => 36_152_320],
        'pinterest' => ['max_bytes' => 20 * 1024 * 1024, 'max_width' => null],
        'tiktok' => ['max_bytes' => 20 * 1024 * 1024, 'max_width' => 1080, 'max_height' => 1080, 'mimes' => ['image/jpeg', 'image/webp']],
    ],

    /*
    |--------------------------------------------------------------------------
    | Per-network Video Limits
    |--------------------------------------------------------------------------
    |
    | The networks that accept more than `limits.video`. Anything missing here
    | falls back to those limits. A post for several networks must fit the
    | strictest one.
    |
    */

    'publish_video' => [

        // YouTube Shorts can last three minutes. Longer videos would exceed the
        // upload limit and the time a publish job has.
        'youtube' => ['max_duration' => 180],

    ],

    /*
    |--------------------------------------------------------------------------
    | Per-network Image Shape
    |--------------------------------------------------------------------------
    |
    | The aspect ratios a network accepts, as width divided by height. Only
    | Instagram refuses images over this, from 4:5 to 1.91:1, and it doesn't
    | apply the rule to videos.
    |
    | The other networks accept any shape, so this is never checked when a post
    | is saved. Verified in August 2026.
    |
    */

    'publish_image' => [

        'instagram' => ['min_aspect' => 0.8, 'max_aspect' => 1.91],

    ],

];
