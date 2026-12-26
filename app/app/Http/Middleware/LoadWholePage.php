<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

/**
 * Makes the browser open the page itself when the app was redirected to it.
 *
 * Inertia would show it in a frame, where Claude and ChatGPT refuse to load.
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
