<?php

use App\Http\Middleware\EnsureMcpScope;
use App\Http\Middleware\EnsurePlanAccess;
use App\Http\Middleware\IdentifyAuthenticatedUser;
use App\Http\Middleware\RecordUserActivity;
use App\Mcp\Servers\SocialMediaServer;
use Illuminate\Support\Facades\Route;
use Laravel\Mcp\Facades\Mcp;

/**
 * The MCP server accepts both Sanctum and Passport tokens.
 *
 * Sanctum comes first, and ignores the tokens it doesn't know. EnsureMcpScope
 * only checks the scope of Passport tokens. `throttle:mcp` counts every call,
 * and the tools that publish also use the `publish` limit.
 */
Mcp::web('/mcp/social-media', SocialMediaServer::class)
    ->middleware([
        'auth:sanctum,api',
        EnsureMcpScope::class,
        'throttle:mcp',
        IdentifyAuthenticatedUser::class,
        RecordUserActivity::class,
        EnsurePlanAccess::class,
    ]);

/**
 * The endpoints an OAuth client uses to discover the server and register
 * itself.
 *
 * The limit is loose, because the requests of many customers come from the same
 * servers. `redirect_domains` in config/mcp.php decides who can register.
 */
Route::middleware('throttle:mcp-oauth')->group(function (): void {
    Mcp::oauthRoutes();
});
