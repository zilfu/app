<?php

namespace App\Support;

/**
 * Recognizes a TikTok publish id, which names an upload rather than a video.
 *
 * Older posts store one as their `platform_id`, and TikTok refuses a whole
 * request that contains one.
 */
class TikTokPublishId
{
    /**
     * Get the id as a string, without the precision loss of a float.
     */
    public static function videoId(array $status): ?string
    {
        $id = $status['data']['publicaly_available_post_id'][0] ?? null;

        return (is_int($id) && $id > 0) || (is_string($id) && $id !== '')
            ? (string) $id
            : null;
    }

    public static function matches(mixed $value): bool
    {
        return is_string($value)
            && str_starts_with($value, 'v_')
            && str_contains($value, '~');
    }
}
