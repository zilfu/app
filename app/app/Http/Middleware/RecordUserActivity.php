<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Records when a user was last active, at most once per 24 hours.
 *
 * Background refreshes and impersonation don't count.
 */
class RecordUserActivity
{
    /**
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        if ($request->isMethod('GET') && $request->headers->has('X-Inertia-Partial-Data')) {
            return $response;
        }

        if ($request->hasSession() && $request->session()->has('impersonate_admin_id')) {
            return $response;
        }

        $user = $request->user();

        if (! $user instanceof User) {
            return $response;
        }

        $now = now();
        $cutoff = $now->copy()->subDay();

        if ($user->last_activity_at?->gt($cutoff)) {
            return $response;
        }

        $updated = User::query()
            ->whereKey($user->getKey())
            ->where(fn (Builder $query) => $query
                ->whereNull('last_activity_at')
                ->orWhere('last_activity_at', '<=', $cutoff))
            ->toBase()
            ->update(['last_activity_at' => $now]);

        if ($updated) {
            $user->last_activity_at = $now;
        }

        return $response;
    }
}
