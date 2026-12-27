<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class SupportedSocial implements ValidationRule
{
    /**
     * Every platform a post can go to, whether or not it is enabled.
     * OAuthManager decides which ones can be connected.
     *
     * @var list<string>
     */
    private const SUPPORTED = [
        'threads',
        'x',
        'instagram',
        'linkedin',
        'tiktok',
        'facebook',
        'pinterest',
        'youtube',
        'google_business',
    ];

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value)) {
            return;
        }

        if (! in_array($value, self::SUPPORTED, true)) {
            $fail('Unsupported social platform.');
        }
    }
}
