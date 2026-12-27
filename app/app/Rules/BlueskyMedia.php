<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\DataAwareRule;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * Refuses files that Bluesky can't show together, before they reach the queue.
 */
class BlueskyMedia implements DataAwareRule, ValidationRule
{
    private const MAX_IMAGES = 10;

    /** @var array<string, mixed> */
    private array $data = [];

    /**
     * Pass $social when the payload doesn't name it, as when updating a post.
     */
    public function __construct(private ?string $social = null) {}

    /**
     * Get why Bluesky refuses the files of one post, if it does.
     *
     * @param  array<int, mixed>  $types  The type of each file.
     */
    public static function problem(array $types): ?string
    {
        return match (true) {
            in_array('video', $types, true) && count($types) > 1 => 'A Bluesky post takes one video or up to 10 images, not both. Remove the other files, or take the Bluesky account off this post.',
            count($types) > self::MAX_IMAGES => 'A Bluesky post takes up to 10 images. Remove some, or take the Bluesky account off this post.',
            default => null,
        };
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function setData(array $data): static
    {
        $this->data = $data;

        return $this;
    }

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        $social = $this->social ?? (preg_match('/^items\.(\d+)\./', $attribute, $matches)
            ? data_get($this->data, "items.{$matches[1]}.social")
            : null);

        if ($social !== 'bluesky' || ! is_array($value)) {
            return;
        }

        $problem = self::problem(array_column($value, 'type'));

        if ($problem !== null) {
            $fail($problem);
        }
    }
}
