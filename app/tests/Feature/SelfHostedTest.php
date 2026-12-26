<?php

use App\Models\Account;
use App\Models\OrganizationInvitation;
use App\Models\Space;
use App\Models\User;
use App\Services\AccountQuota;
use App\Services\PostQuota;
use App\Services\Registration;
use App\Services\TeamMemberQuota;
use Illuminate\Support\Facades\Cache;
use Inertia\Testing\AssertableInertia as Assert;
use Laravel\Socialite\Socialite;
use Laravel\Socialite\Two\User as SocialiteUser;

beforeEach(function () {
    config(['app.self_hosted' => true]);
});

$signup = [
    'name' => 'Ada',
    'email' => 'ada@example.com',
    'password' => 'password123',
];

it('makes the first account an administrator with full access and no offer to pay', function () use ($signup) {
    $this->post('/signup', $signup)->assertRedirect('/paywall');

    $user = User::sole();
    expect($user->isAdmin())->toBeTrue();
    $this->assertAuthenticatedAs($user);

    $this->get('/paywall')->assertRedirect('/dashboard');
    $this->get('/posts')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('self_hosted', true)
            ->where('trial_offer', null)
            ->where('plan_picker', null));
    $this->get('/backoffice/users')->assertOk();
});

it('closes sign-up once an account exists', function () use ($signup) {
    User::factory()->create();

    $this->get('/signup')->assertRedirect('/signin')->assertSessionHas('error', Registration::CLOSED_MESSAGE);
    $this->post('/signup', $signup)->assertRedirect('/signin')->assertSessionHas('error', Registration::CLOSED_MESSAGE);

    $this->assertGuest();
    $this->assertDatabaseCount('users', 1);
});

it('offers sign-up only until the first account exists', function () {
    $this->get('/signin')->assertInertia(fn (Assert $page) => $page->where('can_sign_up', true));

    User::factory()->create();

    $this->get('/signin')->assertInertia(fn (Assert $page) => $page->where('can_sign_up', false));
});

it('waits for a sign-up in progress before deciding who is first', function () {
    $this->travelTo(now());
    Cache::lock('first-registration', 5)->get();
    User::factory()->create();

    // The lock is free again after five seconds, and by then the server has its account.
    Illuminate\Support\Sleep::fake(syncWithCarbon: true);

    expect(app(Registration::class)->register(fn () => User::factory()->create()))->toBeNull();
    $this->assertDatabaseCount('users', 1);
});

it('makes the first account an administrator when it comes from Google', function () {
    Socialite::fake('google', (new SocialiteUser)->map(['id' => 'google-1', 'name' => 'Ada', 'email' => 'ada@example.com']));

    $this->get('/auth/google/callback')->assertRedirect('/paywall');

    expect(User::sole()->isAdmin())->toBeTrue();
});

it('turns away an unknown Google account once an account exists', function () {
    User::factory()->create();
    Socialite::fake('google', (new SocialiteUser)->map(['id' => 'google-1', 'name' => 'Eve', 'email' => 'eve@example.com']));

    $this->get('/auth/google/callback')
        ->assertRedirect('/signin')
        ->assertSessionHas('error', Registration::CLOSED_MESSAGE);

    $this->assertGuest();
    $this->assertDatabaseCount('users', 1);
});

it('still signs in a known Google account', function () {
    $user = User::factory()->create(['google_id' => 'google-1']);
    Socialite::fake('google', (new SocialiteUser)->map(['id' => 'google-1', 'name' => $user->name, 'email' => $user->email]));

    $this->get('/auth/google/callback')->assertRedirect('/dashboard');

    $this->assertAuthenticatedAs($user);
});

it('lets an invited person create an account, without making them an administrator', function () {
    $space = Space::factory()->for(User::factory()->withoutPlan()->create())->create();
    $raw = OrganizationInvitation::generateRawToken();
    OrganizationInvitation::factory()
        ->for($space->organization)
        ->withRawToken($raw)
        ->create(['email' => 'grace@example.com']);

    $this->post("/invitations/{$raw}/signup", ['name' => 'Grace', 'password' => 'password123', 'password_confirmation' => 'password123'])
        ->assertRedirect('/dashboard');

    $grace = User::query()->where('email', 'grace@example.com')->sole();
    $this->assertAuthenticatedAs($grace);
    expect($grace->isAdmin())->toBeFalse();
});

it('limits nothing', function () {
    $user = User::factory()->withoutPlan()->create();
    Account::factory()->count(3)->for(Space::factory()->for($user))->create();

    expect(app(AccountQuota::class))
        ->mayUseApp($user)->toBeTrue()
        ->maxConnectableAccounts($user)->toBeNull()
        ->allowsConnectLinks($user)->toBeTrue()
        ->and(app(PostQuota::class)->monthlyLimit($user))->toBeNull()
        ->and(app(TeamMemberQuota::class)->memberLimit($user))->toBeNull();
});

it('has no billing routes', function (string $method, string $uri) {
    $admin = User::factory()->create();
    $admin->forceFill(['is_admin' => true])->save();
    Space::factory()->for($admin)->create();

    $this->actingAs($admin)->call($method, str_replace('{user}', (string) $admin->id, $uri))->assertNotFound();
})->with([
    ['GET', '/settings/subscription'],
    ['GET', '/subscription/complete'],
    ['POST', '/subscription/checkout'],
    ['POST', '/subscription/swap'],
    ['POST', '/subscription/portal'],
    ['POST', '/subscription/cancel'],
    ['POST', '/subscription/resume'],
    ['POST', '/paywall/session'],
    ['POST', '/paywall/trial'],
    ['POST', '/stripe/webhook'],
    ['POST', '/backoffice/users/{user}/gift'],
]);
