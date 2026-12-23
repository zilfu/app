<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Middleware\ValidatePostSize as Middleware;

/**
 * Lets media uploads past PHP's `post_max_size`, which videos exceed. PHP never
 * parses their body: ReceiveMediaController streams it to the disk, and holds
 * it to the media limits instead.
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
