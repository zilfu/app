<?php

use App\Models\Space;
use Illuminate\Database\Events\QueryExecuted;
use Illuminate\Support\Facades\DB;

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
