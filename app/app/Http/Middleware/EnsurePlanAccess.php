<?php

namespace App\Http\Middleware;

use App\Models\User;
use App\Services\AccountQuota;
use App\Services\FreeTrial;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Lets users without a plan look at the app, but not change anything.
 *
 * A plan is a subscription, a trial, a gift or the legacy Free plan, and
 * members of a workspace use its owner's. Page loads go through so the app can
 * render behind the paywall dialogs. API and MCP calls are refused.
 *
 * The billing routes stay open, as does the session endpoint the command line
 * tool uses.
 */
class EnsurePlanAccess
{
    /** @var list<string> */
    private const EXEMPT_ROUTES = [
        'paywall',
        'paywall.*',
        'settings.subscription',
        'access.suspended',
        'subscription.*',
        'api.subscription.*',
        'session.show',
        'api.session.show',
    ];

    public function __construct(private AccountQuota $quota, private FreeTrial $trial) {}

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user instanceof User
            || $request->routeIs(...self::EXEMPT_ROUTES)
            || $this->quota->mayUseApp($user)) {
            return $next($request);
        }

        $browsing = $request->hasSession() && $request->isMethodSafe();

        if ($browsing && ! $this->trial->mustVerifyForTrial($user)) {
            return $next($request);
        }

        $message = 'Choose a plan to keep using Zilfu.';

        if ($request->expectsJson() || ! $request->hasSession()) {
            abort(402, "{$message} Subscribe at ".route('paywall').'.');
        }

        return redirect()->route('paywall');
    }
}
