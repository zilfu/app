<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Hides the billing routes on a self-hosted server.
 *
 * This includes the Stripe webhook, which accepts events from anyone when no
 * secret is set.
 */
class EnsureBillingEnabled
{
    public function handle(Request $request, Closure $next): Response
    {
        abort_if(config('app.self_hosted'), 404);

        return $next($request);
    }
}
