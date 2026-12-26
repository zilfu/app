<?php

namespace App\Exceptions;

use RuntimeException;

/**
 * A post that a driver refuses before asking the platform, because it can't go
 * out as written.
 *
 * PublishPost doesn't retry it.
 */
class PostUnpublishableException extends RuntimeException {}
