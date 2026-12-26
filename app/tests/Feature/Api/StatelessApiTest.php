<?php

use Illuminate\Foundation\Http\Middleware\ValidateCsrfToken;
use Illuminate\Routing\Middleware\SubstituteBindings;
use Illuminate\Support\Facades\Route;

/**
 * The API must not use the `web` group, because its CSRF check would refuse
 * every write.
 *
 * ValidateCsrfToken skips itself in tests, so these check the middleware
 * instead of a response.
 */
/**
 * Get the route's middleware, with groups expanded to their classes.
 */
function apiRouteMiddleware(string $name): array
{
    $route = Route::getRoutes()->getByName($name);

    expect($route)->not->toBeNull("Route [{$name}] is not registered.");

    return [
        ...$route->gatherMiddleware(),
        ...app('router')->gatherRouteMiddleware($route),
    ];
}

it('does not apply the web group or CSRF validation to api write routes', function (string $name) {
    $middleware = apiRouteMiddleware($name);

    expect($middleware)->not->toContain('web')
        ->and($middleware)->not->toContain(ValidateCsrfToken::class);
})->with([
    'api.posts.store',
    'api.posts.update',
    'api.posts.destroy',
    'api.media.store',
    'api.media.sign',
    'api.slots.store',
    'api.spaces.store',
]);

it('still resolves route model bindings without the web group', function () {
    expect(apiRouteMiddleware('api.posts.store'))->toContain(SubstituteBindings::class);
});

it('keeps token authentication and throttling on the api mount', function () {
    $middleware = apiRouteMiddleware('api.posts.store');

    expect($middleware)->toContain('auth:sanctum')
        ->and($middleware)->toContain('throttle:api');
});

it('leaves the inertia mount of the same controllers stateful', function () {
    $middleware = apiRouteMiddleware('posts.store');

    expect($middleware)->toContain('web')
        ->and($middleware)->toContain('auth');
});
