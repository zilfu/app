<?php

use App\Enums\OrganizationRole;
use App\Models\Space;
use App\Models\User;

it('keeps the old team URL working', function () {
    $space = Space::factory()->create();

    $this->actingAs($space->user)
        ->withUnencryptedCookie('space_id', (string) $space->id)
        ->get('/settings/team')
        ->assertRedirect('/settings/organization/team');
});

it('shows the owner their organization', function () {
    $space = Space::factory()->create();

    $this->actingAs($space->user)
        ->withUnencryptedCookie('space_id', (string) $space->id)
        ->get('/settings/organization')
        ->assertSuccessful()
        ->assertInertia(fn ($page) => $page
            ->component('settings/organization')
            ->etc());
});

it('sends a manager who does not own the organization to the team', function () {
    $space = Space::factory()->create();
    $member = User::factory()->create();
    $space->members()->attach($member->id, [
        'permissions' => OrganizationRole::Manager->permissionValues(),
        'joined_at' => now(),
    ]);

    $this->actingAs($member)
        ->withUnencryptedCookie('space_id', (string) $space->id)
        ->get('/settings/organization')
        ->assertRedirect('/settings/organization/team');

    $this->actingAs($member)
        ->withUnencryptedCookie('space_id', (string) $space->id)
        ->get('/settings/organization/team')
        ->assertSuccessful()
        ->assertInertia(fn ($page) => $page
            ->component('settings/team')
            ->etc());
});

it('keeps content roles out of team management', function () {
    $space = Space::factory()->create();
    $creator = User::factory()->create();
    $space->members()->attach($creator->id, [
        'permissions' => OrganizationRole::Creator->permissionValues(),
        'joined_at' => now(),
    ]);

    $this->actingAs($creator)
        ->withUnencryptedCookie('space_id', (string) $space->id)
        ->get('/settings/organization')
        ->assertRedirect('/posts');

    $this->actingAs($creator)
        ->withUnencryptedCookie('space_id', (string) $space->id)
        ->get('/settings/organization/team')
        ->assertForbidden();
});

it('refuses a brand save from someone who does not own the organization', function () {
    $space = Space::factory()->create();
    $member = User::factory()->create();
    $space->members()->attach($member->id, ['permissions' => ['manage_team'], 'joined_at' => now()]);

    $this->actingAs($member)
        ->withUnencryptedCookie('space_id', (string) $space->id)
        ->put('/settings/organization', ['name' => 'Not Mine'])
        ->assertForbidden();

    expect($space->organization->fresh()->name)->not->toBe('Not Mine');
});
