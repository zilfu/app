<?php

namespace App\Services\Posts;

/**
 * A client who decides through an approval link. They have no account, only the
 * name they typed.
 */
readonly class GuestReviewer
{
    public function __construct(public string $name) {}
}
