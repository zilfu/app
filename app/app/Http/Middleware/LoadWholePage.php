<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

/**
 * Has the browser open the address itself when the app followed a redirect to
 * it, as it does after a sign-in.
 *
 * For pages that are not Inertia's and lead on to another site. Inertia shows
 * such a page in a frame over the one it was on, and Claude and ChatGPT refuse
 * to load in a frame, so approving there went nowhere.
 */
class LoadWholePage
{
    public function handle(Request $request, Closure $next): Response
    {
        return $request->inertia()
            ? Inertia::location($request->fullUrl())
            : $next($request);
    }
}
