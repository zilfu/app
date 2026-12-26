<?php

namespace App\Exceptions;

/**
 * The user authorized the app but shared no pages with it.
 */
class OAuthNoPagesGrantedException extends \Exception
{
    public function __construct(public string $social)
    {
        parent::__construct("No {$social} pages were granted to the app.");
    }
}
