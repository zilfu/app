<?php

namespace App\Jobs\Middleware;

use App\Support\SentryUser;
use Closure;

/**
 * Names the account a queued job works for on its error reports.
 *
 * The id isn't cleared afterwards, because the worker reports the exception
 * after the job. Sentry resets it when the next job starts.
 */
class IdentifyUser
{
    public function __construct(private readonly ?int $userId) {}

    public function handle(object $job, Closure $next): mixed
    {
        SentryUser::identify($this->userId);

        return $next($job);
    }
}
