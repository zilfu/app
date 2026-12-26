<?php

namespace App\Exceptions;

use RuntimeException;

/**
 * The account is switched off, by its owner or by AccountParker.
 *
 * PublishPost skips the failure email for this one, because a lapsed plan can
 * fail hundreds of posts at once.
 */
class AccountPausedException extends RuntimeException {}
