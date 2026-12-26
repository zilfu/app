<?php

namespace App\Support;

/**
 * An Instagram or Facebook Story: one image or video, shown for 24 hours.
 *
 * A post is a Story when its `post_type` setting says so. Other values of that
 * setting have no effect, because clients may store their own.
 */
class Story
{
    public const POST_TYPE = 'story';

    /** @var list<string> */
    public const SOCIALS = ['instagram', 'facebook'];

    /**
     * Determine if these settings ask for a Story, on any network.
     */
    public static function requested(mixed $metadata): bool
    {
        return is_array($metadata) && ($metadata['post_type'] ?? null) === self::POST_TYPE;
    }

    /**
     * Determine if a post with these settings is published as a Story.
     */
    public static function is(?string $social, mixed $metadata): bool
    {
        return in_array($social, self::SOCIALS, true) && self::requested($metadata);
    }

    /**
     * Get the name that the media limits are stored under, because a Story has
     * its own.
     */
    public static function limitsKey(?string $social, mixed $metadata): ?string
    {
        return self::is($social, $metadata) ? "{$social}_story" : $social;
    }
}
