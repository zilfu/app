<?php

namespace App\Exceptions;

/**
 * The platform refused a direct message because the person last wrote too
 * long ago. Retrying won't help until they write again.
 */
class MessagingWindowClosedException extends \RuntimeException
{
    public function __construct(?\Throwable $previous = null)
    {
        parent::__construct(
            'You can only reply within 24 hours of their last message. It will open again when they write back.',
            0,
            $previous,
        );
    }
}
