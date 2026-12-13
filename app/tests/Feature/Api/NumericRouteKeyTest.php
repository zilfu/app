<?php

use App\Models\Space;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Events\QueryExecuted;
use Illuminate\Routing\Route;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route as RouteFacade;

/**
 * PostgreSQL fails a bigint comparison with text, which SQLite accepts, so
 * these tests check that the id never reaches a query at all.
 */
it('answers 404 without querying when a model id is not a number', function (string $path) {
    $space = Space::factory()->create();
    $this->actingAs($space->user);

    $bindings = [];
    DB::listen(function (QueryExecuted $query) use (&$bindings) {
        $bindings = [...$bindings, ...$query->bindings];
    });

    $this->getJson(str_replace('{space}', (string) $space->id, $path))->assertNotFound();

    expect($bindings)->not->toContain('imported');
})->with([
    'post' => '/api/spaces/{space}/posts/imported',
    'space' => '/api/spaces/imported',
    'account' => '/api/spaces/{space}/accounts/imported/analytics',
    'organization' => '/api/organizations/imported/members',
]);

it('still finds a post by its numeric id', function () {
    $space = Space::factory()->create();
    $account = App\Models\Account::factory()->for($space)->create();
    $post = App\Models\Post::factory()->for($space->user)->for($account)->create();

    $this->actingAs($space->user)
        ->getJson("/api/spaces/{$space->id}/posts/{$post->id}")
        ->assertSuccessful()
        ->assertJsonPath('data.id', $post->id);
});

/**
 * The constraint lives on the route groups, so a new route outside them could
 * bring the 500 back. This fails until that route is constrained too.
 */
it('constrains every route that resolves a model by a numeric id', function () {
    $unconstrained = collect(RouteFacade::getRoutes()->getRoutes())
        ->filter(fn (Route $route) => str_starts_with((string) $route->getActionName(), 'App\\'))
        ->flatMap(fn (Route $route) => collect($route->signatureParameters(['subClass' => Model::class]))
            ->filter(fn (ReflectionParameter $parameter) => in_array($parameter->getName(), $route->parameterNames(), true))
            ->filter(fn (ReflectionParameter $parameter) => (new ($parameter->getType()->getName()))->getKeyType() === 'int')
            ->reject(fn (ReflectionParameter $parameter) => ($route->wheres[$parameter->getName()] ?? null) === '[0-9]+')
            ->map(fn (ReflectionParameter $parameter) => $route->uri().' {'.$parameter->getName().'}'))
        ->values()
        ->all();

    expect($unconstrained)->toBe([]);
});
