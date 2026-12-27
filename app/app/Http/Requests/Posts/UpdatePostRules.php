<?php

namespace App\Http\Requests\Posts;

use App\Enums\MediaType;
use App\Enums\PostStatus;
use App\Models\Media;
use App\Models\Post;
use App\Models\User;
use App\Rules\GoogleBusinessPostShape;
use App\Rules\PlatformContentLength;
use App\Rules\StoryShape;
use App\Rules\TikTokPhotoTitle;
use App\Services\Media\MediaLimits;
use App\Support\Story;
use Illuminate\Support\Facades\Validator as ValidatorFacade;
use Illuminate\Validation\Validator;

class UpdatePostRules
{
    /**
     * Get the rules for a partial update.
     *
     * The payload names no platform, so it is taken from the post. YouTube's
     * title is only required when `metadata` is sent, or rescheduling a post
     * would fail.
     *
     * `$post` is only null when the API documentation is exported.
     *
     * @param  array<string, mixed>  $input
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public static function rules(?Post $post, array $input): array
    {
        $social = $post?->account?->social;
        $isPhoto = $social === 'tiktok' && (array_key_exists('media', $input)
            ? data_get($input, 'media.0.type') === 'image'
            : ($post !== null && $post->media()->orderBy('order')->first()?->type === MediaType::Image));

        // The same limit per network as when creating, taken from the post's
        // account. The `max` is a fallback for networks without one.
        //
        // Don't turn this into a docblock, because Scramble would publish it.
        $content = ['sometimes', 'string', 'max:63206', new PlatformContentLength($social, $isPhoto)];

        // A Story doesn't show its text, so it needs none and has no limit.
        if (Story::is($social, self::metadata($post, $input))) {
            $content = ['sometimes', 'nullable', 'string', 'max:63206'];
        }

        $rules = array_merge(
            [
                // When to publish, as a Unix timestamp in milliseconds.
                'at' => ['sometimes', 'nullable', 'integer'],
                // `true` turns the post back into a draft. `false` schedules it, or publishes it now without `at`.
                'is_draft' => ['sometimes', 'boolean'],
                'content' => $content,
            ],
            PostFieldRules::media('media', ['sometimes', 'nullable', 'array']),
            PostFieldRules::children('children', new PlatformContentLength($social), ['sometimes', 'nullable', 'array']),
            PostFieldRules::metadata('metadata', ['sometimes', 'nullable', 'array']),
        );

        if ($social === 'tiktok') {
            $rules['metadata.title'][] = new TikTokPhotoTitle($social, $isPhoto);
        }

        if ($social === 'pinterest' && array_key_exists('metadata', $input)) {
            $rules['metadata.board_id'] = ['required', 'string'];
        }

        if (in_array($social, ['pinterest', 'instagram', 'tiktok'], true) && array_key_exists('media', $input)) {
            $rules['media'] = ['required', 'array'];
        }

        if ($social === 'youtube') {
            /**
             * The description is optional, and an empty one arrives as null.
             */
            $rules['content'] = ['nullable', ...$content, 'not_regex:/[<>]/'];

            /**
             * An empty bag would clear the title too, so it also counts as
             * sent.
             */
            if (array_key_exists('metadata', $input)) {
                $rules['metadata.title'] = ['required', 'string', 'max:100', 'not_regex:/[<>]/'];
            }

            /**
             * YouTube takes exactly one video. Without a `media` key, the
             * attachments don't change.
             */
            if (array_key_exists('media', $input)) {
                $rules['media'] = ['required', 'array', 'size:1'];
                $rules['media.*.type'] = ['required', 'in:video'];
            }

            /**
             * YouTube has no threads. `max:0` still allows an empty list,
             * unlike `prohibited`.
             */
            $rules['children'] = ['sometimes', 'nullable', 'array', 'max:0'];
        }

        return $rules;
    }

    /**
     * Match the wording in CreatePostsRules::messages().
     *
     * Only rules that exist for YouTube alone may name it, because the others
     * also apply to other networks.
     *
     * @return array<string, string>
     */
    public static function messages(?string $social): array
    {
        return [
            'metadata.board_id.required' => 'A Pinterest post needs a board ID.',
            'metadata.title.required' => 'A YouTube post needs a video title.',
            'metadata.title.max' => 'A title cannot be longer than 100 characters.',
            'metadata.title.not_regex' => 'A YouTube title cannot contain < or >.',
            'content.not_regex' => 'A YouTube description cannot contain < or >.',
            'media.required' => match ($social) {
                'pinterest' => 'A Pinterest post needs at least one image or video.',
                'instagram' => 'An Instagram post needs at least one image or video.',
                'tiktok' => 'A TikTok post needs at least one image or video.',
                default => 'A YouTube post needs a video.',
            },
            'media.size' => 'A YouTube post takes one video and nothing else.',
            'media.*.type.in' => $social === 'youtube'
                ? 'YouTube publishes video only.'
                : 'An attachment must be an image, a video or a PDF.',
            'children.max' => 'A YouTube post cannot be a thread. Remove the extra parts, or take the YouTube account off this post.',
            'metadata.link.url' => 'The link must be a full URL, starting with https://.',
            'metadata.cover_image_url.url' => 'The cover image must be a full URL, starting with https://.',
            'metadata.category_id.regex' => 'The category must be a YouTube category id, which is a number.',
        ];
    }

    /**
     * Check what depends on both the update and the stored post.
     *
     * Switching a TikTok post between photo and video changes its limits, and
     * so does turning a post into a Story or back.
     *
     * @param  array<string, mixed>  $input
     */
    public static function after(?Post $post, array $input): callable
    {
        return function (Validator $validator) use ($post, $input): void {
            if ($post !== null) {
                self::checkStory($validator, $post, $input);
                self::checkGoogleBusiness($validator, $post, $input);
            }

            if ($post?->account?->social !== 'tiktok' || ! array_key_exists('media', $input)) {
                return;
            }

            $isPhoto = data_get($input, 'media.0.type') === 'image';
            $stored = ValidatorFacade::make([
                ...(! array_key_exists('content', $input) ? ['content' => $post->content] : []),
                ...(! array_key_exists('metadata', $input) ? ['title' => $post->metadata['title'] ?? null] : []),
            ], [
                'content' => ['nullable', new PlatformContentLength('tiktok', $isPhoto)],
                'title' => ['nullable', new TikTokPhotoTitle('tiktok', $isPhoto)],
            ]);

            foreach ($stored->errors()->messages() as $field => $messages) {
                foreach ($messages as $message) {
                    $validator->errors()->add($field === 'title' ? 'metadata.title' : $field, $message);
                }
            }
        };
    }

    /**
     * @param  array<string, mixed>  $input
     */
    private static function checkStory(Validator $validator, Post $post, array $input): void
    {
        $social = $post->account->social;
        $metadata = self::metadata($post, $input);
        $sendsMedia = array_key_exists('media', $input);

        /**
         * Older posts may hold any `post_type`, which must not stop an update
         * that doesn't touch it.
         */
        if (array_key_exists('metadata', $input) || Story::is($social, $metadata)) {
            $problems = StoryShape::problems(
                $social,
                $metadata,
                $sendsMedia ? count((array) $input['media']) : $post->media->count(),
                array_key_exists('children', $input) ? ! empty($input['children']) : $post->children->isNotEmpty(),
            );

            foreach ($problems as $field => $problem) {
                if (! $validator->errors()->has($field)) {
                    $validator->errors()->add($field, $problem);
                }
            }
        }

        if (Story::is($social, $metadata) === $post->isStory()) {
            return;
        }

        /**
         * MediaResolver checks the files that are sent, but not the ones that
         * the post keeps.
         */
        if (! $sendsMedia && ! $validator->errors()->has('media')) {
            foreach ($post->media as $media) {
                $violation = app(MediaLimits::class)
                    ->violation($media, Story::limitsKey($social, $metadata), $post->media->count() > 1);

                if ($violation !== null) {
                    $validator->errors()->add('media', $violation);

                    break;
                }
            }
        }

        if ($post->isStory() && ! array_key_exists('content', $input)) {
            $stored = ValidatorFacade::make(
                ['content' => $post->content],
                ['content' => ['nullable', new PlatformContentLength($social)]],
            );

            foreach ($stored->errors()->get('content') as $message) {
                $validator->errors()->add('content', $message);
            }
        }
    }

    /**
     * @param  array<string, mixed>  $input
     */
    private static function checkGoogleBusiness(Validator $validator, Post $post, array $input): void
    {
        if ($post->account->social !== 'google_business') {
            return;
        }

        $problems = GoogleBusinessPostShape::problems(
            self::metadata($post, $input),
            array_key_exists('media', $input)
                ? array_column((array) $input['media'], 'type')
                : $post->media->map(fn (Media $media): string => $media->type->value)->all(),
            array_key_exists('children', $input) ? ! empty($input['children']) : $post->children->isNotEmpty(),
        );

        foreach ($problems as $field => $problem) {
            if (! $validator->errors()->has($field)) {
                $validator->errors()->add($field, $problem);
            }
        }
    }

    /**
     * Get the settings the post will have, which an update replaces as a whole.
     *
     * @param  array<string, mixed>  $input
     */
    private static function metadata(?Post $post, array $input): mixed
    {
        return array_key_exists('metadata', $input) ? $input['metadata'] : $post?->metadata;
    }

    /**
     * Determine if this person may edit the post: it is theirs or they manage
     * the space, and it isn't published yet.
     */
    public static function editable(Post $post, User $user): bool
    {
        if ($post->account?->space?->canChangeWorkOf($post->user_id, $user) !== true) {
            return false;
        }

        return in_array($post->status, [PostStatus::Draft, PostStatus::Scheduled, PostStatus::Error], true);
    }
}
