<?php

namespace App\Exceptions;

use Exception;
use Throwable;

/**
 * A platform refused a post for a reason that no retry can change.
 *
 * The message is written for the person who scheduled the post. The status and
 * body are kept for Sentry.
 */
class PublishRefusedException extends Exception
{
    public function __construct(
        string $message,
        public readonly int $status,
        public readonly ?string $responseBody = null,
        ?Throwable $previous = null,
    ) {
        parent::__construct($message, previous: $previous);
    }
}
