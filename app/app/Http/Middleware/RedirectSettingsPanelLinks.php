<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Settings used to be a sheet over whatever page was open, addressed by query
 * string: `/posts?panel=settings&settings=accounts`. Each section is a page
 * now, but the old addresses are in emails already sent and in bookmarks.
 */
class RedirectSettingsPanelLinks
{
    private const ROUTES = [
        'accounts' => 'settings.accounts',
        'posting-times' => 'settings.posting-times',
        'ai-agents' => 'settings.ai-agents',
        'api' => 'settings.api',
        'webhooks' => 'settings.webhooks',
    ];

    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->isMethod('GET') || $request->query('panel') !== 'settings') {
            return $next($request);
        }

        $section = $request->query('settings');

        /** Flash is aged out after one request, and a failed connect says why in it. */
        $request->session()->reflash();

        /** The sheet opened on the accounts when it was given no section it knew. */
        return redirect()->route(self::ROUTES[is_string($section) ? $section : ''] ?? 'settings.accounts');
    }
}
