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
    | The video limits are the most that any network accepts from us, and
    | `publish_video` lists the networks that accept less. The width comes from
    | Threads and Instagram, the size from Threads and Facebook, and the
    | duration from X and Facebook. Verified in December 2026.
    |
    | A larger file also has to be downloaded, uploaded and processed within the
    | time that a publish job has, so only raise `max_bytes` on a fast server.
    |
    */

    'limits' => [

        // The size above which a file is refused outright. It exceeds the
        // publishing limits on purpose, so users can see their file and why it
        // can't be published.
        'upload' => [
            'image' => (int) env('MEDIA_UPLOAD_IMAGE_MAX_BYTES', 100 * 1024 * 1024),
            'video' => (int) env('MEDIA_UPLOAD_VIDEO_MAX_BYTES', 2 * 1024 * 1024 * 1024),
            'document' => 100 * 1024 * 1024,
        ],

        'mimes' => [
            'image/jpeg',
            'image/png',
            'image/webp',
            'video/mp4',
            'video/quicktime',
            'application/pdf',
        ],

        'image' => [
            'max_bytes' => (int) env('MEDIA_IMAGE_MAX_BYTES', 32 * 1024 * 1024),
            'max_pixels' => (int) env('MEDIA_IMAGE_MAX_PIXELS', 60_000_000),
        ],

        'video' => [
            'max_bytes' => (int) env('MEDIA_VIDEO_MAX_BYTES', 1024 * 1024 * 1024),
            'max_width' => (int) env('MEDIA_VIDEO_MAX_WIDTH', 1920),
            'max_duration' => (int) env('MEDIA_VIDEO_MAX_DURATION', 20 * 60),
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
    | Bluesky gets a new copy of every JPEG, because it publishes the file as it
    | is: photos would carry their location, and lose their rotation.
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
        'bluesky' => ['max_bytes' => 2_000_000, 'max_width' => 4000, 'max_height' => 4000, 'mimes' => ['image/png', 'image/webp']],
    ],

    /*
    |--------------------------------------------------------------------------
    | Per-network Video Limits
    |--------------------------------------------------------------------------
    |
    | The networks that accept less than `limits.video`. Anything missing here
    | falls back to those limits. A post for several networks must fit the
    | strictest one. Verified in December 2026.
    |
    */

    'publish_video' => [

        // A video in a carousel is not a Reel, and Instagram refuses it when it
        // is longer than a minute.
        'instagram' => [
            'max_bytes' => 300 * 1024 * 1024,
            'max_duration' => 15 * 60,
            'max_carousel_duration' => 60,
        ],

        'threads' => ['max_duration' => 5 * 60],

        // The most that TikTok's API takes. Some accounts are allowed less, which
        // only TikTokPublishDriver can check.
        'tiktok' => ['max_duration' => 10 * 60],

        'linkedin' => ['max_bytes' => 500 * 1024 * 1024],

        'pinterest' => ['max_duration' => 5 * 60],

        // Channels that never verified their phone number can't go above this.
        'youtube' => ['max_duration' => 15 * 60],

        'bluesky' => ['max_bytes' => 300_000_000, 'max_duration' => 10 * 60],

        // Stories have their own limits, named by App\Support\Story.
        'instagram_story' => ['max_bytes' => 100 * 1024 * 1024, 'max_duration' => 60],
        'facebook_story' => ['max_duration' => 60],

    ],

    /*
    |--------------------------------------------------------------------------
    | Per-network Document Limits
    |--------------------------------------------------------------------------
    |
    | The networks that take PDFs. The others refuse them.
    |
    | LinkedIn also stops at 300 pages, which only LinkedIn checks. Verified in
    | December 2026.
    |
    | https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/documents-api
    |
    */

    'publish_document' => [

        'linkedin' => ['max_bytes' => 100 * 1024 * 1024],

    ],

    /*
    |--------------------------------------------------------------------------
    | Per-network Image Shape
    |--------------------------------------------------------------------------
    |
    | The aspect ratios a network accepts, as width divided by height. Only
    | Instagram refuses images over this, from 4:5 to 1.91:1, and it doesn't
    | apply the rule to videos or Stories.
    |
    | The other networks accept any shape, so this is never checked when a post
    | is saved. Verified in August 2026.
    |
    */

    'publish_image' => [

        'instagram' => ['min_aspect' => 0.8, 'max_aspect' => 1.91],

    ],

];
