<?php

namespace App\Exceptions;

/**
 * A connection the driver refused for a reason the user can act on.
 *
 * OAuthController shows this message as it is, and replaces every other one.
 */
class OAuthConnectRefusedException extends \Exception {}
