<?php

namespace App\Rules;

use App\Support\Story;
use Closure;
use Illuminate\Contracts\Validation\DataAwareRule;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * Refuses a Story that can't be published, before it reaches the queue.
 *
 * This is attached to `items.*.social` because that key is always present,
 * unlike the metadata.
 */
class StoryShape implements DataAwareRule, ValidationRule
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
        if (! is_string($value) || ! preg_match('/^items\.(\d+)\./', $attribute, $matches)) {
            return;
        }

        $item = data_get($this->data, "items.{$matches[1]}");
        $media = data_get($item, 'main.media');
        $children = data_get($item, 'children');

        $problems = self::problems(
            $value,
            data_get($item, 'metadata'),
            is_array($media) ? count($media) : 0,
            is_array($children) && $children !== [],
        );

        foreach ($problems as $problem) {
            $fail($problem);
        }
    }

    /**
     * Get what is wrong with a Story, by the field it is about.
     *
     * @return array<string, string>
     */
    public static function problems(string $social, mixed $metadata, int $files, bool $hasChildren): array
    {
        if (! Story::requested($metadata)) {
            return [];
        }

        if (! Story::is($social, $metadata)) {
            return ['metadata.post_type' => 'Only Instagram and Facebook accounts can publish a Story.'];
        }

        return array_filter([
            'media' => match (true) {
                $files === 0 => 'A Story needs an image or a video.',
                $files > 1 => 'A Story takes one image or video. Remove the others, or publish this as a post.',
                default => null,
            },
            'children' => $hasChildren
                ? 'A Story cannot be a thread. Remove the extra parts, or publish this as a post.'
                : null,
        ]);
    }
}
