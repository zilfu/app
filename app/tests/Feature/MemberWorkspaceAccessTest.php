<?php

use App\Enums\OrganizationRole;
use App\Mail\Workspace\OrganizationInvitationMail;
use App\Models\Account;
use App\Models\Organization;
use App\Models\OrganizationInvitation;
use App\Models\OrganizationMember;
use App\Models\Post;
use App\Models\PostReview;
use App\Models\Space;
use App\Models\User;
use Illuminate\Support\Facades\Mail;

beforeEach(function () {
    $this->owner = User::factory()->gifted()->create();
    $this->bakery = Space::factory()->for($this->owner)->create(['name' => 'Bakery']);
    $this->organization = $this->bakery->organization;
    $this->florist = Space::factory()->for($this->owner)->for($this->organization)->create(['name' => 'Florist']);
});

/**
 * @param  array<int, Space>|null  $spaces
 */
function teammate(Organization $organization, OrganizationRole $role, ?array $spaces): User
{
    $user = User::factory()->create();

    OrganizationMember::factory()->for($organization)->for($user)
        ->permissions($role->permissions())
        ->create()
        ->limitToSpaces($spaces === null ? null : array_map(fn (Space $space) => $space->id, $spaces));

    return $user;
}

it('shows a limited member only the chosen spaces', function () {
    $client = teammate($this->organization, OrganizationRole::Approver, [$this->bakery]);

    expect($client->accessibleSpaces()->pluck('id')->all())->toBe([$this->bakery->id])
        ->and($this->bakery->isAccessibleBy($client))->toBeTrue()
        ->and($this->bakery->roleFor($client))->toBe(OrganizationRole::Approver)
        ->and($this->florist->isAccessibleBy($client))->toBeFalse()
        ->and($this->florist->roleFor($client))->toBeNull()
        ->and($this->florist->permissionsFor($client))->toBe([]);

    $this->actingAs($client)->getJson('/api/spaces')->assertJsonCount(1, 'data');
    $this->actingAs($client)->getJson("/api/spaces/{$this->florist->id}/posts")->assertForbidden();
    $this->actingAs($client)->getJson("/api/spaces/{$this->bakery->id}/posts")->assertSuccessful();
});

it('keeps a member of every space in spaces added later, and a limited one out', function () {
    $everywhere = teammate($this->organization, OrganizationRole::Creator, null);
    $limited = teammate($this->organization, OrganizationRole::Creator, [$this->bakery]);

    $later = Space::factory()->for($this->owner)->for($this->organization)->create();

    expect($later->isAccessibleBy($everywhere))->toBeTrue()
        ->and($later->isAccessibleBy($limited))->toBeFalse();
});

it('never widens access when the last chosen space is deleted', function (bool $force) {
    $client = teammate($this->organization, OrganizationRole::Approver, [$this->bakery]);

    $force ? $this->bakery->forceDelete() : $this->bakery->delete();

    expect($client->accessibleSpaces()->exists())->toBeFalse()
        ->and($this->florist->isAccessibleBy($client))->toBeFalse();
})->with(['soft delete' => false, 'hard delete' => true]);

it('ignores a cookie for a space the member cannot open', function () {
    $client = teammate($this->organization, OrganizationRole::Approver, [$this->bakery]);
    teammate($this->organization, OrganizationRole::Creator, [$this->florist]);

    $this->actingAs($client)
        ->withCookie('space_id', (string) $this->florist->id)
        ->get('/approvals')
        ->assertInertia(fn ($page) => $page
            ->where('current_space_id', $this->bakery->id)
            ->has('auth.spaces', 1)
            // Nothing tells the client about the other workspace or its team.
            ->where('organization.space_count', 1)
            ->where('organization.people', fn ($people) => $people->pluck('id')->all() === [$this->owner->id, $client->id]));
});

it('emails only the approvers who can open the space', function () {
    Mail::fake();

    $bakeryClient = teammate($this->organization, OrganizationRole::Approver, [$this->bakery]);
    teammate($this->organization, OrganizationRole::Approver, [$this->florist]);
    $lead = teammate($this->organization, OrganizationRole::Manager, null);

    $post = Post::factory()->for($this->owner)->for(Account::factory()->for($this->bakery))->create();
    $review = PostReview::factory()->create(['space_id' => $this->bakery->id, 'post_id' => $post->id]);

    expect($review->approvers()->modelKeys())
        ->toEqualCanonicalizing([$this->owner->id, $bakeryClient->id, $lead->id]);
});

it('stops telling someone about a post in a space they can no longer open', function () {
    $writer = teammate($this->organization, OrganizationRole::Creator, null);
    $reviewer = teammate($this->organization, OrganizationRole::Approver, null);

    $post = Post::factory()->for($writer)->for(Account::factory()->for($this->bakery))->create();
    $review = PostReview::factory()->create([
        'space_id' => $this->bakery->id,
        'post_id' => $post->id,
        'requested_by_user_id' => $writer->id,
    ]);
    $review->comments()->create(['user_id' => $reviewer->id, 'body' => 'Nice.']);

    expect($review->participants()->modelKeys())->toEqualCanonicalizing([$writer->id, $reviewer->id]);

    OrganizationMember::query()->where('user_id', $reviewer->id)->sole()->limitToSpaces([$this->florist->id]);

    expect($review->fresh()->participants()->modelKeys())->toBe([$writer->id]);
});

it('lets a limited manager run their spaces but not the team', function () {
    $manager = teammate($this->organization, OrganizationRole::Manager, [$this->bakery]);

    expect($this->bakery->canManageSettingsBy($manager))->toBeTrue()
        ->and($this->florist->canManageSettingsBy($manager))->toBeFalse();

    $this->actingAs($manager)
        ->patchJson("/api/organizations/{$this->organization->id}/members/{$manager->id}", ['space_ids' => null])
        ->assertForbidden();

    $this->actingAs($manager)
        ->postJson("/api/organizations/{$this->organization->id}/invitations", ['email' => 'new@example.com', 'role' => 'manager'])
        ->assertForbidden();
});

it('changes the spaces and the role of a member separately', function () {
    $member = teammate($this->organization, OrganizationRole::Creator, null);
    $url = "/api/organizations/{$this->organization->id}/members/{$member->id}";
    $membership = fn () => OrganizationMember::query()->where('user_id', $member->id)->sole();

    $this->actingAs($this->owner)->patchJson($url, ['space_ids' => [$this->florist->id]])->assertNoContent();
    expect($membership()->spaceIds())->toBe([$this->florist->id])
        ->and($membership()->role())->toBe(OrganizationRole::Creator);

    $this->patchJson($url, ['role' => 'publisher'])->assertNoContent();
    expect($membership()->spaceIds())->toBe([$this->florist->id])
        ->and($membership()->role())->toBe(OrganizationRole::Publisher);

    $this->getJson("/api/organizations/{$this->organization->id}/members")
        ->assertJsonPath('data.0.space_ids', [$this->florist->id]);

    $this->patchJson($url, ['space_ids' => null])->assertNoContent();
    expect($membership()->spaceIds())->toBeNull();

    $this->patchJson($url, [])->assertJsonValidationErrors('role');
});

it('refuses an empty choice and spaces of another organization', function () {
    $member = teammate($this->organization, OrganizationRole::Creator, null);
    $foreign = Space::factory()->create();
    $url = "/api/organizations/{$this->organization->id}/members/{$member->id}";

    $this->actingAs($this->owner)->patchJson($url, ['space_ids' => []])->assertJsonValidationErrors('space_ids');
    $this->patchJson($url, ['space_ids' => [$foreign->id]])->assertJsonValidationErrors('space_ids.0');

    expect($this->florist->isAccessibleBy($member))->toBeTrue();
});

it('invites someone to chosen spaces only', function () {
    Mail::fake();

    $this->actingAs($this->owner)
        ->postJson("/api/organizations/{$this->organization->id}/invitations", [
            'email' => 'client@example.com',
            'role' => 'approver',
            'space_ids' => [$this->florist->id],
        ])
        ->assertCreated()
        ->assertJsonPath('data.space_ids', [$this->florist->id]);

    Mail::assertQueued(OrganizationInvitationMail::class, function (OrganizationInvitationMail $mail): bool {
        return str_contains($mail->render(), 'Accepting gives you access to Florist.');
    });
});

it('gives a new account only the spaces of the invitation', function () {
    $raw = OrganizationInvitation::generateRawToken();
    OrganizationInvitation::factory()->for($this->organization)->withRawToken($raw)->create([
        'email' => 'client@example.com',
        'space_ids' => [$this->florist->id],
    ]);

    $this->get("/invitations/{$raw}")
        ->assertInertia(fn ($page) => $page->where('invitation.space_names', ['Florist']));

    $this->post("/invitations/{$raw}/signup", [
        'name' => 'Client',
        'password' => 'correct-horse-battery',
        'password_confirmation' => 'correct-horse-battery',
    ])->assertRedirect(route('dashboard'))->assertPlainCookie('space_id', (string) $this->florist->id);

    $client = User::query()->where('email', 'client@example.com')->sole();

    expect($client->accessibleSpaces()->pluck('id')->all())->toBe([$this->florist->id]);
});

it('does not accept an invitation whose spaces are all gone', function () {
    $raw = OrganizationInvitation::generateRawToken();
    OrganizationInvitation::factory()->for($this->organization)->withRawToken($raw)->create([
        'space_ids' => [$this->florist->id],
    ]);

    $this->florist->delete();

    $this->get("/invitations/{$raw}")->assertInertia(fn ($page) => $page->where('status', 'no_spaces'));
});

it('explains why a member whose spaces are all gone sees nothing', function () {
    $client = teammate($this->organization, OrganizationRole::Approver, [$this->bakery]);
    $this->bakery->delete();

    $this->actingAs($client)->get('/dashboard')->assertRedirect(route('access.suspended'));
    $this->get('/access-suspended')->assertInertia(fn ($page) => $page->where('organizations', []));
});
