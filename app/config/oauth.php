<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Platform Names
    |--------------------------------------------------------------------------
    |
    | The names shown in connection errors, by driver.
    |
    */

    'platform_names' => [
        'threads' => 'Threads',
        'tiktok' => 'TikTok',
        'facebook' => 'Facebook',
        'instagram' => 'Instagram',
        'pinterest' => 'Pinterest',
        'linkedin' => 'LinkedIn',
        'x' => 'X',
        'youtube' => 'YouTube',
        'bluesky' => 'Bluesky',
    ],

    /*
    |--------------------------------------------------------------------------
    | Scope Labels
    |--------------------------------------------------------------------------
    |
    | The names of the permissions we request, for connection errors. A scope
    | without a label is shown as it is.
    |
    */

    'scope_labels' => [
        // Threads
        'threads_basic' => 'Basic profile access',
        'threads_content_publish' => 'Publish posts',
        'threads_manage_insights' => 'Read insights',
        'threads_manage_replies' => 'Manage replies',
        'threads_read_replies' => 'Read replies',

        // TikTok
        'user.info.basic' => 'Basic profile access',
        'user.info.profile' => 'Read your username',
        'video.publish' => 'Publish videos',
        'video.upload' => 'Upload videos',
        'video.list' => 'Read your videos',

        // Facebook
        'pages_show_list' => 'See your Pages',
        'pages_manage_posts' => 'Publish posts to your Pages',
        'pages_read_engagement' => 'Read Page engagement',
        'pages_read_user_content' => 'Read comments and shares',
        'pages_manage_engagement' => 'Reply to comments',
        'pages_manage_metadata' => 'Receive Page updates',
        'business_management' => 'Access Pages owned by your business portfolio',

        // Instagram
        'instagram_business_basic' => 'Basic profile access',
        'instagram_business_content_publish' => 'Publish content',
        'instagram_business_manage_insights' => 'Read insights',
        'instagram_business_manage_comments' => 'Manage comments',

        // Pinterest
        'pins:read' => 'Read your Pins',
        'pins:read_secret' => 'Read your secret Pins',
        'pins:write' => 'Create Pins',
        'pins:write_secret' => 'Create secret Pins',
        'boards:read' => 'Read your boards',
        'boards:read_secret' => 'Read your secret boards',
        'boards:write' => 'Manage your boards',
        'boards:write_secret' => 'Manage your secret boards',
        'user_accounts:read' => 'Basic profile access',

        // X
        'tweet.read' => 'Read your posts',
        'tweet.write' => 'Publish posts',
        'users.read' => 'Basic profile access',
        'offline.access' => 'Stay connected without re-authorizing',
        'media.write' => 'Upload media',

        // LinkedIn
        'r_basicprofile' => 'Basic profile access',
        'w_member_social' => 'Publish posts as you',
        'w_organization_social' => 'Publish posts as your organization',
        'rw_organization_admin' => 'Manage your organization Pages',
        'r_organization_social' => 'Read organization posts',
        'r_member_postAnalytics' => 'Read post analytics',

        // YouTube, whose scopes are URLs
        'https://www.googleapis.com/auth/youtube.readonly' => 'Read your channel and videos',
        'https://www.googleapis.com/auth/youtube.upload' => 'Upload videos',

        // Bluesky
        'atproto' => 'Basic profile access',
        'repo:app.bsky.feed.post?action=create' => 'Publish posts',
        'blob:*/*' => 'Upload images and videos',
        'rpc:com.atproto.repo.uploadBlob?aud=*' => 'Upload videos',
    ],

    /*
    |--------------------------------------------------------------------------
    | Capability Scopes
    |--------------------------------------------------------------------------
    |
    | The OAuth scopes each feature needs, by platform. A platform that isn't
    | listed never loses the feature.
    |
    | Only list scopes the account can work without. A missing scope it can't
    | work without must lead to a reconnect instead.
    |
    */

    'capability_scopes' => [
        'threads' => [
            // Threads doesn't report its scopes, so these are only known once a
            // call is refused.
            'first_comment' => ['threads_manage_replies'],
            'inbox' => ['threads_read_replies'],
            'post_import' => ['threads_read_replies'],
        ],

        'instagram' => [
            'first_comment' => ['instagram_business_manage_comments'],
            'inbox' => ['instagram_business_manage_comments'],
        ],

        'facebook' => [
            'first_comment' => ['pages_manage_engagement'],
            'inbox' => ['pages_manage_engagement'],
            'post_import' => ['pages_read_user_content'],
        ],
    ],

];
