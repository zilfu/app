<?php

namespace App\Exceptions;

use RuntimeException;

/**
 * A post that can't go out as written, because the driver refuses it or the
 * platform can't process its file.
 *
 * PublishPost doesn't retry it.
 */
class PostUnpublishableException extends RuntimeException {}
