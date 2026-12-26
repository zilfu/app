<?php

namespace App\Rules;

use App\Support\Story;
use Closure;
use Illuminate\Contracts\Validation\DataAwareRule;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * Requires a new post to have text, except where the network doesn't need any:
 * a YouTube video has a title instead, and a Story shows no text.
 */
class PostText implements DataAwareRule, ValidationRule
{
    /**
     * Laravel reads this to also run the rule when the text is missing.
     */
    public bool $implicit = true;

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
        if ($value !== null && (! is_string($value) || trim($value) !== '')) {
            return;
        }

        if (! preg_match('/^items\.(\d+)\./', $attribute, $matches)) {
            return;
        }

        $item = data_get($this->data, "items.{$matches[1]}");
        $social = data_get($item, 'social');

        if ($social === 'youtube' || Story::is(is_string($social) ? $social : null, data_get($item, 'metadata'))) {
            return;
        }

        $fail('Write something to post.');
    }
}
