<?php

namespace App\Http\Middleware;

use App\Models\AdAttribution;
use App\Models\User;
use App\Support\CookieConsent;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Deletes the ad attribution of a user who refuses marketing cookies.
 *
 * Their payment is reported from a webhook, which can't see the cookie.
 */
class ForgetRefusedAdAttribution
{
    /**
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user instanceof User
            && $user->created_at?->gt(now()->subDays(AdAttribution::KEPT_FOR_DAYS))
            && ! $request->session()->has('impersonate_admin_id')
            && $request->hasCookie(CookieConsent::name())
            && ! CookieConsent::allowsMarketing($request)) {
            AdAttribution::query()->where('user_id', $user->id)->delete();
        }

        return $next($request);
    }
}
