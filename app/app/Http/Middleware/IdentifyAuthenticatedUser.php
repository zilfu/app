<?php

namespace App\Http\Middleware;

use App\Support\SentryUser;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Names the user on error reports.
 *
 * AppServiceProvider listens to the other guards' events, but Passport's fires
 * none. Must run after `auth`.
 */
class IdentifyAuthenticatedUser
{
    public function handle(Request $request, Closure $next): Response
    {
        SentryUser::identify($request->user()?->getAuthIdentifier());

        return $next($request);
    }
}
