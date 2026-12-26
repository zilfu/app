<?php

namespace App\Support;

use Sentry\State\Scope;

use function Sentry\configureScope;

/**
 * Names the account an error happened to, by its id and nothing else.
 */
class SentryUser
{
    public static function identify(?int $userId): void
    {
        if ($userId === null) {
            return;
        }

        configureScope(function (Scope $scope) use ($userId): void {
            $scope->setUser(['id' => (string) $userId]);
        });
    }
}
