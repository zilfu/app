<?php

use App\Models\Slot;
use App\Models\Space;
use App\Models\User;
use App\Models\Webhook;

it('shows the posting times', function () {
    $space = Space::factory()->create();
    Slot::factory()->for($space)->create(['day_of_week' => 1, 'time' => '09:00']);

    $this->actingAs($space->user)
        ->get('/settings/posting-times')
        ->assertSuccessful()
        ->assertInertia(fn ($page) => $page
            ->component('settings/posting-times')
            ->where('space.id', $space->id)
            ->has('slots.data', 1)
            ->has('availableSlots')
        );
});

it('shows the webhooks', function () {
    $space = Space::factory()->create();
    Webhook::factory()->for($space)->create(['url' => 'https://example.com/hook']);

    $this->actingAs($space->user)
        ->get('/settings/webhooks')
        ->assertSuccessful()
        ->assertInertia(fn ($page) => $page
            ->component('settings/webhooks')
            ->where('space.id', $space->id)
            ->where('webhooks.data.0.url', 'https://example.com/hook')
        );
});

/** On a phone the list is a page of its own, and each row says how things stand. */
it('counts what the list of sections shows', function () {
    $space = Space::factory()->create();
    Slot::factory()->for($space)->create(['day_of_week' => 1, 'time' => '09:00']);
    Slot::factory()->for($space)->create(['day_of_week' => 2, 'time' => '09:00']);
    Webhook::factory()->for($space)->create();
    Webhook::factory()->for($space)->inactive()->create();

    $this->actingAs($space->user)
        ->get('/settings')
        ->assertSuccessful()
        ->assertInertia(fn ($page) => $page
            ->component('settings/index')
            ->where('slot_count', 2)
            ->where('webhook_count', 1)
        );
});

it('keeps the counts from someone who cannot open those sections', function () {
    $space = Space::factory()->create();
    $member = User::factory()->create();
    $space->members()->attach($member->id, ['permissions' => ['create_posts'], 'joined_at' => now()]);

    $this->actingAs($member)
        ->withCookie('space_id', (string) $space->id)
        ->get('/settings')
        ->assertSuccessful()
        ->assertInertia(fn ($page) => $page
            ->where('slot_count', null)
            ->where('webhook_count', null)
        );
});

/** Settings was a sheet over any page; its addresses are in emails already sent. */
it('sends an old settings panel link to the page of that section', function (string $path, string $target) {
    $space = Space::factory()->create();

    $this->actingAs($space->user)->get($path)->assertRedirect($target);
})->with([
    ['/posts?panel=settings&settings=accounts', '/settings/accounts'],
    ['/analytics?range=30d&panel=settings&settings=posting-times', '/settings/posting-times'],
    ['/posts?panel=settings&settings=ai-agents', '/ai-agents'],
    ['/posts?panel=settings&settings=api', '/settings/api'],
    ['/posts?panel=settings&settings=webhooks', '/settings/webhooks'],
    'retired section' => ['/posts?panel=settings&settings=general', '/settings/accounts'],
    'no section' => ['/posts?panel=settings', '/settings/accounts'],
    'not a name' => ['/posts?panel=settings&settings[]=api', '/settings/accounts'],
]);

it('leaves the other panels of a page alone', function () {
    $space = Space::factory()->create();

    $this->actingAs($space->user)->get('/analytics?panel=share')->assertSuccessful();
});

it('keeps the pages that moved reachable at their old address', function (string $path, string $target) {
    $space = Space::factory()->create();

    $this->actingAs($space->user)->get($path)->assertRedirect($target);
})->with([
    ['/webhooks', '/settings/webhooks'],
    ['/settings/ai-agents', '/ai-agents'],
]);
