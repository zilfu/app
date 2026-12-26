<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Middleware\ValidatePostSize as Middleware;

/**
 * Lets media uploads exceed PHP's `post_max_size`.
 *
 * ReceiveMediaController streams them and applies the media limits.
 */
class ValidatePostSize extends Middleware
{
    public function handle($request, Closure $next)
    {
        if ($request->isMethod('PUT') && $request->is('media-uploads/*')) {
            return $next($request);
        }

        return parent::handle($request, $next);
    }
}
