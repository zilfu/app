<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\DataAwareRule;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * Refuses a YouTube post that can't be published, before it reaches the queue.
 *
 * This is attached to `items.*.social` because that key is always present,
 * unlike the metadata. PlatformContentLength and `max:100` check the lengths.
 */
class YouTubePostShape implements DataAwareRule, ValidationRule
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
        if ($value !== 'youtube') {
            return;
        }

        if (! preg_match('/^items\.(\d+)\./', $attribute, $matches)) {
            return;
        }

        $index = $matches[1];

        $media = data_get($this->data, "items.{$index}.main.media");
        $media = is_array($media) ? $media : [];

        $videos = collect($media)
            ->filter(fn ($item) => is_array($item) && ($item['type'] ?? null) === 'video');

        if ($videos->isEmpty()) {
            $fail('A YouTube post needs a video.');
        } elseif (count($media) > 1) {
            /**
             * YouTube takes one video, and anything else would be dropped
             * silently.
             */
            $fail('A YouTube post takes one video and nothing else. Remove the other attachments, or take the YouTube account off this post.');
        }

        $title = data_get($this->data, "items.{$index}.metadata.title");
        $title = is_string($title) ? trim($title) : '';

        if ($title === '') {
            $fail('A YouTube post needs a video title.');
        } elseif (preg_match('/[<>]/', $title)) {
            $fail('A YouTube title cannot contain < or >.');
        }

        $content = data_get($this->data, "items.{$index}.main.content");

        if (is_string($content) && preg_match('/[<>]/', $content)) {
            $fail('A YouTube description cannot contain < or >.');
        }

        $children = data_get($this->data, "items.{$index}.children");

        if (is_array($children) && $children !== []) {
            /**
             * The driver would publish the first post and leave the rest in
             * Processing.
             */
            $fail('A YouTube post cannot be a thread. Remove the extra parts, or take the YouTube account off this post.');
        }
    }
}
