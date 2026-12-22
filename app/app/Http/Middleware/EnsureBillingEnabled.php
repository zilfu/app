<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * A self-hosted server sells nothing, so its billing routes do not exist. That
 * includes the Stripe webhook, which only checks signatures once a secret is
 * set and would otherwise take events from anyone.
 */
class EnsureBillingEnabled
{
    public function handle(Request $request, Closure $next): Response
    {
        abort_if(config('app.self_hosted'), 404);

        return $next($request);
    }
}
