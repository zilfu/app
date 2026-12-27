<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\DataAwareRule;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * Refuses a Google Business Profile post that can't be published, before it
 * reaches the queue.
 *
 * This is attached to `items.*.social` because that key is always present,
 * unlike the metadata.
 */
class GoogleBusinessPostShape implements DataAwareRule, ValidationRule
{
    /** @var array<string, mixed> */
    private array $data = [];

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
        if ($value !== 'google_business' || ! preg_match('/^items\.(\d+)\./', $attribute, $matches)) {
            return;
        }

        $item = data_get($this->data, "items.{$matches[1]}");
        $media = data_get($item, 'main.media');
        $children = data_get($item, 'children');

        $problems = self::problems(
            data_get($item, 'metadata'),
            is_array($media) ? array_column($media, 'type') : [],
            is_array($children) && $children !== [],
        );

        foreach ($problems as $problem) {
            $fail($problem);
        }
    }

    /**
     * Get what is wrong with the post, by the field it is about.
     *
     * @param  array<int, mixed>  $mediaTypes
     * @return array<string, string>
     */
    public static function problems(mixed $metadata, array $mediaTypes, bool $hasChildren): array
    {
        $button = data_get($metadata, 'call_to_action');
        $link = data_get($metadata, 'link');

        return array_filter([
            'media' => match (true) {
                in_array('video', $mediaTypes, true) => 'Google Business Profile does not take videos. Use an image, or take the profile off this post.',
                count($mediaTypes) > 1 => 'A Google Business Profile post takes one image. Remove the others, or take the profile off this post.',
                default => null,
            },
            'metadata.link' => match (true) {
                filled($button) && $button !== 'CALL' && blank($link) => 'Add the link that the Google Business Profile button opens.',
                blank($button) && filled($link) => 'Choose a button for the link. Google Business Profile only shows links on a button.',
                default => null,
            },
            'children' => $hasChildren
                ? 'A Google Business Profile post cannot be a thread. Remove the extra parts, or take the profile off this post.'
                : null,
        ]);
    }
}
