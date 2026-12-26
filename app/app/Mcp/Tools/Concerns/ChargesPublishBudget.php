<?php

namespace App\Mcp\Tools\Concerns;

use Illuminate\Support\Facades\RateLimiter;
use Laravel\Mcp\Request;

trait ChargesPublishBudget
{
    /**
     * Count this call against the `publish` limit, and return the seconds to
     * wait when it is spent.
     *
     * Every MCP tool shares one route, so middleware can't tell them apart. The
     * key is the API's, so both share one allowance.
     */
    private function chargePublishBudget(Request $request): ?int
    {
        // The limiter reads the request's user, which isn't set when a tool
        // runs outside the HTTP kernel, as in the tests.
        $http = request()->duplicate();
        $http->setUserResolver(fn () => $request->user());

        $limit = RateLimiter::limiter('publish')($http);
        $key = md5('publish'.$limit->key);

        if (RateLimiter::tooManyAttempts($key, $limit->maxAttempts)) {
            return RateLimiter::availableIn($key);
        }

        RateLimiter::hit($key, $limit->decaySeconds);

        return null;
    }
}
