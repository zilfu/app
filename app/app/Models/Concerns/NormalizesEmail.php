<?php

namespace App\Models\Concerns;

use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Support\Str;

trait NormalizesEmail
{
    protected function email(): Attribute
    {
        return Attribute::make(
            set: fn (mixed $value): mixed => is_string($value) ? Str::lower($value) : $value,
        );
    }
}
