<?php

namespace App\Exceptions;

use RuntimeException;

/**
 * A file that can't be copied from its link. The message is shown to the user.
 */
class MediaDownloadException extends RuntimeException {}
