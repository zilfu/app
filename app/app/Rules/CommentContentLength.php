<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\DataAwareRule;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * The limits for comments, which are lower than those for posts.
 */
class CommentContentLength implements DataAwareRule, ValidationRule
{
    /** @var array<string, int> */
    public const LIMITS = [
        'threads' => 500,
        'instagram' => 2200,
        'facebook' => 8000,
        'linkedin' => 1250,
        'bluesky' => 300,
    ];

    /**
     * The strictest of the limits below.
     */
    public const FALLBACK = 500;

    /** @var array<string, mixed> */
    private array $data = [];

    /**
     * @param  int|null  $limit  Pass the resolved limit when the target account is
     *                           already known; leave null to derive it from the
     *                           `items` the composer is posting to.
     */
    public function __construct(private ?int $limit = null) {}

    public static function for(?string $social): int
    {
        return self::LIMITS[$social] ?? self::FALLBACK;
    }

    /**
     * Get the strictest limit across several platforms, because one comment
     * goes to all of them. Platforms without comments are ignored.
     *
     * @param  array<int, mixed>  $socials
     */
    public static function across(array $socials): int
    {
        $limits = array_values(array_intersect_key(
            self::LIMITS,
            array_flip(array_filter($socials, is_string(...))),
        ));

        return $limits === [] ? self::FALLBACK : min($limits);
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
        if (! is_string($value)) {
            return;
        }

        $limit = $this->limit
            ?? self::across(array_column((array) data_get($this->data, 'items', []), 'social'));

        if (mb_strlen($value) > $limit) {
            $fail("A follow-up comment cannot exceed {$limit} characters.");
        }
    }
}
