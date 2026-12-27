<?php

namespace App\Http\Requests\Posts;

use App\Rules\TikTokPhotoTitle;

class PostFieldRules
{
    /**
     * The audiences TikTok accepts. Anything else would only fail when
     * publishing.
     *
     * @var list<string>
     */
    public const PRIVACY_LEVELS = [
        'PUBLIC_TO_EVERYONE',
        'MUTUAL_FOLLOW_FRIENDS',
        'FOLLOWER_OF_CREATOR',
        'SELF_ONLY',
    ];

    /**
     * The audiences YouTube accepts, sent as `privacy_status` instead of
     * TikTok's `privacy_level`.
     *
     * @var list<string>
     */
    public const YOUTUBE_PRIVACY_STATUSES = [
        'public',
        'unlisted',
        'private',
    ];

    /**
     * The buttons a Google Business Profile post can have. `CALL` dials the
     * number on the profile, and the others open `link`.
     *
     * @var list<string>
     */
    public const CALLS_TO_ACTION = [
        'LEARN_MORE',
        'BOOK',
        'ORDER',
        'SHOP',
        'SIGN_UP',
        'CALL',
    ];

    /**
     * @param  array<int, mixed>  $rootRules
     * @return array<string, array<int, mixed>>
     */
    public static function media(string $key, array $rootRules = ['nullable', 'array']): array
    {
        return [
            $key => $rootRules,
            "{$key}.*.url" => ['required', 'string'],
            // `document` is a PDF, which only LinkedIn publishes, as a carousel of its pages. It must be the only file.
            "{$key}.*.type" => ['required', 'in:image,video,document'],
            // The name of the file. LinkedIn shows it on a PDF whose post has no title. A file already in the library keeps its name.
            "{$key}.*.name" => ['nullable', 'string', 'max:255'],
        ];
    }

    /**
     * @param  array<int, mixed>  $rootRules
     * @return array<string, array<int, mixed>>
     */
    public static function metadata(string $key, array $rootRules = ['nullable', 'array']): array
    {
        return [
            $key => $rootRules,
            "{$key}.topic_tag" => ['nullable', 'string'],
            // `story` publishes to Instagram or Facebook as a Story. Any other value is only stored.
            "{$key}.post_type" => ['nullable', 'string'],
            "{$key}.link" => ['nullable', 'url'],
            "{$key}.privacy_level" => ['nullable', 'string', 'in:'.implode(',', self::PRIVACY_LEVELS)],
            "{$key}.allow_comments" => ['nullable', 'boolean'],
            "{$key}.allow_duet" => ['nullable', 'boolean'],
            "{$key}.allow_stitch" => ['nullable', 'boolean'],
            "{$key}.branded_content" => ['nullable', 'boolean'],
            "{$key}.brand_organic" => ['nullable', 'boolean'],
            "{$key}.board_id" => ['nullable', 'string'],
            // Used by Pinterest, YouTube and LinkedIn documents, which share
            // this limit.
            // YouTubePostShape and UpdatePostRequest add YouTube's own rules.
            //
            // Don't turn this into a docblock, because Scramble would publish
            // it.
            "{$key}.title" => ['nullable', 'string', 'max:100', new TikTokPhotoTitle],
            "{$key}.cover_image_url" => ['nullable', 'url'],
            "{$key}.privacy_status" => ['nullable', 'string', 'in:'.implode(',', self::YOUTUBE_PRIVACY_STATUSES)],
            "{$key}.made_for_kids" => ['nullable', 'boolean'],
            "{$key}.category_id" => ['nullable', 'string', 'regex:/^[0-9]+$/'],
            // The button on a Google Business Profile post. Every button except `CALL` opens `link`.
            "{$key}.call_to_action" => ['nullable', 'string', 'in:'.implode(',', self::CALLS_TO_ACTION)],
        ];
    }

    /**
     * Get the metadata keys a request may write, read from the rules above.
     *
     * The same column holds what publishing wrote, such as the error and the
     * permalink, which must be kept.
     *
     * @return list<string>
     */
    public static function metadataKeys(): array
    {
        $keys = array_filter(
            array_keys(self::metadata('metadata')),
            fn (string $key): bool => str_starts_with($key, 'metadata.'),
        );

        return array_values(array_map(
            fn (string $key): string => substr($key, strlen('metadata.')),
            $keys,
        ));
    }

    /**
     * @param  array<int, mixed>  $rootRules
     * @return array<string, array<int, mixed>>
     */
    public static function children(string $key, mixed $contentRule, array $rootRules = ['nullable', 'array']): array
    {
        return array_merge(
            [
                $key => $rootRules,
                "{$key}.*.content" => ['required', 'string', $contentRule],
            ],
            self::media("{$key}.*.media"),
        );
    }
}
