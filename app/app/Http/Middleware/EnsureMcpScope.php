<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Laravel\Passport\AccessToken;
use Laravel\Passport\Exceptions\MissingScopeException;
use Symfony\Component\HttpFoundation\Response;

/**
 * Requires the MCP scope from OAuth tokens.
 *
 * Sanctum tokens use the same endpoint and have no scopes. Must run after
 * `auth`, which attaches the token to the user.
 */
class EnsureMcpScope
{
    public function handle(Request $request, Closure $next): Response
    {
        $token = $request->user()?->currentAccessToken();

        if ($token instanceof AccessToken && $token->cant('mcp:use')) {
            throw new MissingScopeException('mcp:use');
        }

        return $next($request);
    }
}
