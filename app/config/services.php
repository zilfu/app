<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
        'segment_id' => env('RESEND_SEGMENT_ID'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'threads' => [
        'client_id' => env('THREADS_CLIENT_ID'),
        'client_secret' => env('THREADS_CLIENT_SECRET'),
        'redirect_uri' => env('THREADS_REDIRECT_URI'),
        'scopes' => 'threads_basic,threads_content_publish,threads_manage_insights,threads_manage_replies,threads_read_replies',
        'webhook_verify_token' => env('THREADS_WEBHOOK_VERIFY_TOKEN'),
    ],

    'tiktok' => [
        'client_key' => env('TIKTOK_CLIENT_KEY'),
        'client_secret' => env('TIKTOK_CLIENT_SECRET'),
        'redirect_uri' => env('TIKTOK_REDIRECT_URI'),
        'scopes' => 'user.info.basic,user.info.profile,video.publish,video.upload,video.list',
    ],

    'facebook' => [
        'client_id' => env('FACEBOOK_CLIENT_ID'),
        'client_secret' => env('FACEBOOK_CLIENT_SECRET'),
        'redirect_uri' => env('FACEBOOK_REDIRECT_URI'),
        'scopes' => 'pages_manage_posts,pages_read_engagement,pages_show_list,pages_read_user_content,business_management,pages_manage_engagement,pages_manage_metadata',
        'webhook_verify_token' => env('FACEBOOK_WEBHOOK_VERIFY_TOKEN'),
    ],

    'google' => [
        'client_id' => env('GOOGLE_CLIENT_ID'),
        'client_secret' => env('GOOGLE_CLIENT_SECRET'),
        'redirect' => env('GOOGLE_REDIRECT_URI'),
    ],

    // Separate from the clients for sign-in and YouTube, because Google has to
    // approve the project before it may use these APIs.
    'google_business' => [
        'client_id' => env('GOOGLE_BUSINESS_CLIENT_ID'),
        'client_secret' => env('GOOGLE_BUSINESS_CLIENT_SECRET'),
        'redirect_uri' => env('GOOGLE_BUSINESS_REDIRECT_URI'),
        'scopes' => 'https://www.googleapis.com/auth/business.manage',
    ],

    'instagram' => [
        'client_id' => env('INSTAGRAM_CLIENT_ID'),
        'client_secret' => env('INSTAGRAM_CLIENT_SECRET'),
        'redirect_uri' => env('INSTAGRAM_REDIRECT_URI'),
        'scopes' => 'instagram_business_basic,instagram_business_content_publish,instagram_business_manage_insights,instagram_business_manage_comments',
        'webhook_verify_token' => env('INSTAGRAM_WEBHOOK_VERIFY_TOKEN'),
    ],

    'pinterest' => [
        'client_id' => env('PINTEREST_CLIENT_ID'),
        'client_secret' => env('PINTEREST_CLIENT_SECRET'),
        'redirect_uri' => env('PINTEREST_REDIRECT_URI'),
        'scopes' => 'pins:read,pins:read_secret,pins:write,pins:write_secret,boards:read,boards:read_secret,boards:write,boards:write_secret,user_accounts:read',
    ],

    'youtube' => [
        'client_id' => env('YOUTUBE_CLIENT_ID'),
        'client_secret' => env('YOUTUBE_CLIENT_SECRET'),
        'redirect_uri' => env('YOUTUBE_REDIRECT_URI'),
        // The only two scopes our OAuth app is approved for. Requesting any
        // other would make every connection fail.
        'scopes' => 'https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/youtube.upload',
    ],

    // Reports sign-ups to Meta from the server. Without a token, only the
    // browser's pixel does.
    'meta_conversions_api' => [
        'token' => env('META_CONVERSIONS_API_TOKEN'),
        // Meta retires each version after about two years.
        // https://developers.facebook.com/docs/graph-api/changelog/versions
        'graph_version' => env('META_GRAPH_API_VERSION') ?: 'v26.0',
        // Shows events under "Test events" in Events Manager. Leave empty in
        // production.
        'test_event_code' => env('META_TEST_EVENT_CODE'),
    ],

    'x' => [
        'client_id' => env('X_CLIENT_ID'),
        'client_secret' => env('X_CLIENT_SECRET'),
        'redirect_uri' => env('X_REDIRECT_URI'),
        'scopes' => 'tweet.read tweet.write users.read offline.access media.write',
    ],

    'linkedin' => [
        'client_id' => env('LINKEDIN_CLIENT_ID'),
        'client_secret' => env('LINKEDIN_CLIENT_SECRET'),
        'redirect_uri' => env('LINKEDIN_REDIRECT_URI'),
        // Only turn this on while moving to another LinkedIn developer app,
        // because LinkedIn's person ids differ per app.
        'app_migration_mode' => env('LINKEDIN_APP_MIGRATION_MODE', false),
        // These belong to LinkedIn's Community Management API. An app that uses
        // OpenID needs "openid profile email w_member_social" instead.
        'scopes' => 'r_basicprofile w_member_social w_organization_social rw_organization_admin r_organization_social r_member_postAnalytics',
        // Each version (YYYYMM) works for about a year.
        // https://learn.microsoft.com/en-us/linkedin/marketing/versioning
        'api_version' => env('LINKEDIN_API_VERSION', '202611'),
    ],

];
