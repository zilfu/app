<?php

namespace App\Rules;

use App\Support\GraphemeCounter;
use App\Support\Story;
use App\Support\XCharacterCounter;
use Closure;
use Illuminate\Contracts\Validation\DataAwareRule;
use Illuminate\Contracts\Validation\ValidationRule;

class PlatformContentLength implements DataAwareRule, ValidationRule
{
    /** @var array<string, int> */
    private const LIMITS = [
        'threads' => 500,
        'x' => 280,
        'instagram' => 2200,
        'linkedin' => 3000,
        'tiktok' => 2200,
        'facebook' => 63206,
        'pinterest' => 500,
        'youtube' => 5000,
        'bluesky' => 300,
    ];

    /** @var array<string, mixed> */
    private array $data = [];

    /**
     * Pass $social when the payload doesn't name it, as when updating a post.
     */
    public function __construct(private ?string $social = null, private bool $isPhoto = false) {}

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
        if (! is_string($value)) {
            return;
        }

        $social = $this->social ?? $this->socialFromPayload($attribute);

        if (! is_string($social) || ! array_key_exists($social, self::LIMITS)) {
            return;
        }

        /**
         * A Story doesn't show its text.
         */
        if (preg_match('/^items\.(\d+)\./', $attribute, $matches)
            && Story::is($social, data_get($this->data, "items.{$matches[1]}.metadata"))) {
            return;
        }

        $isPhoto = $this->isPhoto;

        if (preg_match('/^items\.(\d+)\.main\./', $attribute, $matches)) {
            $isPhoto = data_get($this->data, "items.{$matches[1]}.main.media.0.type") === 'image';
        }

        if ($social === 'tiktok' && $isPhoto) {
            if (strlen(mb_convert_encoding($value, 'UTF-16LE', 'UTF-8')) / 2 > 4000) {
                $fail('A TikTok photo caption cannot exceed 4000 characters (emoji may count as two).');
            }

            return;
        }

        $limit = self::LIMITS[$social];
        $length = match ($social) {
            'x' => XCharacterCounter::count($value),
            'bluesky' => GraphemeCounter::count($value),
            default => mb_strlen($value),
        };

        if ($length > $limit) {
            $fail("Content for {$social} cannot exceed {$limit} characters.");
        }
    }

    /**
     * Get the `social` of the item this attribute belongs to.
     */
    private function socialFromPayload(string $attribute): ?string
    {
        if (! preg_match('/^items\.(\d+)\./', $attribute, $matches)) {
            return null;
        }

        $social = data_get($this->data, "items.{$matches[1]}.social");

        return is_string($social) ? $social : null;
    }
}
