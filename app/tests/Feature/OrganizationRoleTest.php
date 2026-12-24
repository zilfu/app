<?php

use App\Enums\OrganizationRole;
use App\Models\Account;
use App\Models\InboxComment;
use App\Models\Organization;
use App\Models\Space;
use App\Models\User;

it('defines the standard role permission bundles', function () {
    expect(OrganizationRole::Creator->permissionValues())->toBe([
        'create_posts',
        'edit_posts',
    ])->and(OrganizationRole::Publisher->permissionValues())->toBe([
        'create_posts',
        'edit_posts',
        'publish_posts',
        'delete_posts',
    ])->and(OrganizationRole::Approver->permissionValues())->toBe([
        'approve_posts',
    ])->and(OrganizationRole::Manager->permissionValues())->toHaveCount(7)
        ->and(OrganizationRole::default())->toBe(OrganizationRole::Creator)
        ->and(OrganizationRole::assignableValues())->toBe([
            'creator',
            'publisher',
            'approver',
            'manager',
        ]);
});

it('resolves the role of an organization member', function () {
    $organization = Organization::factory()->create();

    expect($organization->user->roleFor($organization))->toBe(OrganizationRole::Owner);

    foreach (OrganizationRole::assignable() as $role) {
        $member = User::factory()->create();
        $organization->members()->attach($member->id, [
            'permissions' => $role->permissionValues(),
            'joined_at' => now(),
        ]);

        expect($member->roleFor($organization))->toBe($role);
    }
});

it('leaves a legacy permission combination without a role', function () {
    $organization = Organization::factory()->create();
    $member = User::factory()->create();
    $organization->members()->attach($member->id, [
        'permissions' => ['create_posts'],
        'joined_at' => now(),
    ]);

    expect($member->roleFor($organization))->toBeNull();
});

it('lets only owners and standard managers manage workspace settings', function () {
    $space = Space::factory()->create();

    expect($space->canManageSettingsBy($space->user))->toBeTrue();

    foreach (OrganizationRole::assignable() as $role) {
        $member = User::factory()->create();
        $space->organization->members()->attach($member->id, [
            'permissions' => $role->permissionValues(),
            'joined_at' => now(),
        ]);

        expect($space->canManageSettingsBy($member))->toBe($role === OrganizationRole::Manager);
    }
});

it('shares the exact role with the frontend', function () {
    $space = Space::factory()->create();
    $manager = User::factory()->create();
    $space->organization->members()->attach($manager->id, [
        'permissions' => OrganizationRole::Manager->permissionValues(),
        'joined_at' => now(),
    ]);

    $this->actingAs($manager)
        ->withCookie('space_id', (string) $space->id)
        ->get('/posts')
        ->assertSuccessful()
        ->assertInertia(fn ($page) => $page->where('auth.spaces.0.role', 'manager'));
});

it('does not share inbox counts with roles that cannot open the inbox', function () {
    $space = Space::factory()->create();
    $account = Account::factory()->for($space)->create();
    InboxComment::factory()->for($account)->create();
    $approver = User::factory()->create();
    $space->organization->members()->attach($approver->id, [
        'permissions' => OrganizationRole::Approver->permissionValues(),
        'joined_at' => now(),
    ]);

    $this->actingAs($approver)
        ->withCookie('space_id', (string) $space->id)
        ->get('/posts')
        ->assertSuccessful()
        ->assertInertia(fn ($page) => $page->where('inbox_unanswered', 0));
});
