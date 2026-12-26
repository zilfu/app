<?php

namespace App\Http\Middleware;

use App\Models\Space;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Blocks members without any permission from management pages and endpoints.
 *
 * Policies check the specific permission afterwards. Must run after the `space`
 * middleware.
 */
class EnsureWriter
{
    public function handle(Request $request, Closure $next): Response
    {
        $space = $request->route('space') ?? $request->attributes->get('space');
        $user = $request->user();

        if ($space instanceof Space && $user !== null && $space->isReadOnlyBy($user)) {
            if ($request->expectsJson()) {
                abort(403, 'You have read-only access to this workspace.');
            }

            return redirect()->route('posts')
                ->with('error', 'You have read-only access to this workspace.');
        }

        return $next($request);
    }
}
