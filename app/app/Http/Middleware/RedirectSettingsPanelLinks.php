<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Redirects the old settings links, such as
 * `/posts?panel=settings&settings=accounts`, which are still in sent emails.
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

        /**
         * The flash may explain a failed connection.
         */
        $request->session()->reflash();

        return redirect()->route(self::ROUTES[is_string($section) ? $section : ''] ?? 'settings.accounts');
    }
}
