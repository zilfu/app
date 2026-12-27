<?php

use App\Exceptions\OAuthRefreshException;
use App\Jobs\FetchPostAnalytics;
use App\Jobs\ImportRecentPosts;
use App\Jobs\SyncAccountComments;
use App\Models\Account;
use App\Models\ConnectLink;
use App\Models\Space;
use App\Models\User;
use App\Services\OAuth\OAuthManager;
use App\Services\OAuth\PlatformSwitches;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Laravel\Pennant\Feature;

// The default store is in memory, and can't count who has a platform.
beforeEach(fn () => config(['pennant.default' => 'database']));

/**
 * @return array<string, array{id: string, enabled: bool, missing_env: list<string>, people: int}>
 */
function backofficePlatforms(): array
{
    $platforms = test()->actingAs(User::factory()->admin()->create())
        ->get('/backoffice/platforms')
        ->assertOk()
        ->inertiaProps('platforms');

    return array_column($platforms, null, 'id');
}

test('every platform is on by default', function () {
    $platforms = backofficePlatforms();

    expect(array_keys($platforms))->toBe(app(OAuthManager::class)->supported())
        ->and(array_unique(array_column($platforms, 'enabled')))->toBe([true])
        ->and(array_merge(...array_column($platforms, 'missing_env')))->toBe([])
        ->and(app(OAuthManager::class)->enabled())->toBe(app(OAuthManager::class)->supported());
});

test('a platform without its env stays unavailable while its switch is on', function () {
    config([
        'services.x.client_id' => null,
        'services.x.redirect_uri' => '',
        'services.tiktok.client_key' => null,
    ]);

    $platforms = backofficePlatforms();

    expect($platforms['x'])->toBe(['id' => 'x', 'enabled' => true, 'missing_env' => ['X_CLIENT_ID', 'X_REDIRECT_URI'], 'people' => 0])
        ->and($platforms['tiktok']['missing_env'])->toBe(['TIKTOK_CLIENT_KEY'])
        ->and(app(OAuthManager::class)->isEnabled('x'))->toBeFalse()
        ->and(app(OAuthManager::class)->isEnabled('tiktok'))->toBeFalse();
});

test('admin turns a platform off and on', function () {
    $admin = User::factory()->admin()->create();

    // Turning it off twice, as two open tabs could, changes nothing more.
    foreach ([1, 2] as $_) {
        $this->actingAs($admin)
            ->post('/backoffice/platforms/threads', ['enabled' => false])
            ->assertRedirect()
            ->assertSessionHas('success', 'Threads is now off for everyone.');
    }

    expect(app(OAuthManager::class)->isEnabled('threads'))->toBeFalse()
        ->and(app(OAuthManager::class)->isEnabled('instagram'))->toBeTrue()
        ->and(backofficePlatforms()['threads'])->toBe(['id' => 'threads', 'enabled' => false, 'missing_env' => [], 'people' => 0]);

    $this->actingAs($admin)
        ->post('/backoffice/platforms/threads', ['enabled' => true])
        ->assertRedirect()
        ->assertSessionHas('success', 'Threads is now on for everyone.');

    expect(app(OAuthManager::class)->isEnabled('threads'))->toBeTrue();
});

test('a platform that is off cannot be connected', function () {
    $user = User::factory()->create(['onboarded_at' => now()]);
    Space::factory()->create(['user_id' => $user->id]);
    app(PlatformSwitches::class)->set('threads', false);

    $this->actingAs($user)
        ->get('/settings/accounts')
        ->assertInertia(fn ($page) => $page->where(
            'connect_socials',
            fn ($socials) => ! $socials->contains('threads') && $socials->contains('instagram'),
        ));

    $this->actingAs($user)
        ->get('/oauth/redirect?social=threads')
        ->assertRedirect(route('settings.accounts'))
        ->assertSessionHas('oauth_error', 'Threads is not available yet.');
});

test('a platform that is off stops analytics and renewals but keeps its accounts connected', function () {
    Queue::fake();
    Http::fake();

    $account = Account::factory()->x()->create(['session' => json_encode([
        'access_token' => 'expired',
        'refresh_token' => 'refresh',
        'expires_at' => now()->subMinute()->toIso8601String(),
    ])]);
    app(PlatformSwitches::class)->set('x', false);

    $this->artisan('analytics:fetch')->assertSuccessful();
    $this->artisan('oauth:refresh')->assertSuccessful();

    expect(fn () => app(OAuthManager::class)->ensureFreshToken($account))
        ->toThrow(OAuthRefreshException::class, 'X is not available right now');

    Queue::assertNotPushed(FetchPostAnalytics::class);
    Http::assertNothingSent();
    expect($account->fresh()->disconnected_at)->toBeNull();
});

test('the switch needs a known platform and a value', function () {
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)
        ->post('/backoffice/platforms/myspace', ['enabled' => false])
        ->assertNotFound();

    $this->actingAs($admin)
        ->postJson('/backoffice/platforms/threads', [])
        ->assertJsonValidationErrors('enabled');

    $this->actingAs($admin)
        ->post("/backoffice/users/{$admin->id}/platforms/myspace", ['enabled' => true])
        ->assertNotFound();

    $this->actingAs($admin)
        ->postJson("/backoffice/users/{$admin->id}/platforms/threads", [])
        ->assertJsonValidationErrors('enabled');
});

test('non-admin users cannot see or change platforms', function () {
    $user = User::factory()->create();

    $this->actingAs($user)->get('/backoffice/platforms')->assertForbidden();
    $this->actingAs($user)->post('/backoffice/platforms/threads', ['enabled' => false])->assertForbidden();
    $this->actingAs($user)
        ->post("/backoffice/users/{$user->id}/platforms/threads", ['enabled' => true])
        ->assertForbidden();

    expect(app(OAuthManager::class)->isEnabled('threads'))->toBeTrue()
        ->and(app(PlatformSwitches::class)->isPicked('threads', $user))->toBeFalse();
});

test('admin gives a platform that is off to one user and takes it back', function () {
    $admin = User::factory()->admin()->create();
    [$user, $other] = User::factory()->count(2)->create();
    app(PlatformSwitches::class)->set('x', false);

    $this->actingAs($admin)
        ->post("/backoffice/users/{$user->id}/platforms/x", ['enabled' => true])
        ->assertRedirect()
        ->assertSessionHas('success', "X turned on for {$user->name}.");

    Feature::flushCache();
    $manager = app(OAuthManager::class);
    expect($manager->isEnabled('x', $user))->toBeTrue()
        ->and($manager->isEnabled('x', $other))->toBeFalse()
        ->and($manager->isEnabled('x'))->toBeFalse()
        ->and(backofficePlatforms()['x'])->toMatchArray(['enabled' => false, 'people' => 1]);

    $this->actingAs($admin)
        ->post("/backoffice/users/{$user->id}/platforms/x", ['enabled' => false])
        ->assertRedirect()
        ->assertSessionHas('success', "X turned off for {$user->name}.");

    Feature::flushCache();
    expect(app(OAuthManager::class)->isEnabled('x', $user))->toBeFalse();
    // Checking who has a platform must not store a row for everyone else.
    $this->assertDatabaseMissing('features', ['name' => 'platform:x']);
});

test('a platform still needs its env for a user who was given it', function () {
    $user = User::factory()->create();
    app(PlatformSwitches::class)->setForPerson('x', $user, true);
    config(['services.x.client_id' => null]);

    expect(app(OAuthManager::class)->isEnabled('x', $user))->toBeFalse();
});

test('the user page only lists the platforms that are off for everyone', function () {
    $admin = User::factory()->admin()->create();
    $platforms = fn () => $this->actingAs($admin)
        ->get("/backoffice/users/{$admin->id}")
        ->assertOk()
        ->inertiaProps('platforms');

    expect($platforms())->toBe([]);

    $switches = app(PlatformSwitches::class);
    $switches->set('x', false);
    $switches->set('threads', false);
    $switches->setForPerson('x', $admin, true);

    expect($platforms())->toBe([
        ['id' => 'threads', 'enabled' => false],
        ['id' => 'x', 'enabled' => true],
    ]);
});

test('only the spaces of a user who was given the platform can connect it', function () {
    $owner = User::factory()->gifted()->create(['onboarded_at' => now()]);
    $space = Space::factory()->create(['user_id' => $owner->id]);
    $other = User::factory()->create(['onboarded_at' => now()]);
    Space::factory()->create(['user_id' => $other->id]);

    $switches = app(PlatformSwitches::class);
    $switches->set('x', false);
    $switches->setForPerson('x', $owner, true);

    $this->actingAs($owner)
        ->get('/settings/accounts')
        ->assertInertia(fn ($page) => $page->where('connect_socials', fn ($socials) => $socials->contains('x')));
    $this->actingAs($owner)->get('/oauth/redirect?social=x')->assertRedirectContains('x.com/i/oauth2/authorize');

    $this->actingAs($other)
        ->get('/settings/accounts')
        ->assertInertia(fn ($page) => $page->where('connect_socials', fn ($socials) => ! $socials->contains('x')));
    $this->actingAs($other)
        ->get('/oauth/redirect?social=x')
        ->assertSessionHas('oauth_error', 'X is not available yet.');

    // A client who opens a connect link has no account here, so the space's
    // owner decides.
    [, $token] = ConnectLink::mint($space, $owner);
    auth()->logout();

    $this->get(route('connect.show', $token))
        ->assertInertia(fn ($page) => $page->where('socials', fn ($socials) => $socials->contains('x')));
    $this->get(route('connect.redirect', [$token, 'x']))->assertRedirectContains('x.com/i/oauth2/authorize');
});

test('the accounts of a user who was given the platform keep working', function () {
    Queue::fake();
    Http::fake(['api.x.com/2/oauth2/token' => Http::response([
        'access_token' => 'renewed',
        'refresh_token' => 'next',
        'expires_in' => 7200,
    ])]);

    [$picked, $other] = Account::factory()->x()->count(2)->create(['session' => json_encode([
        'access_token' => 'expired',
        'refresh_token' => 'refresh',
        'expires_at' => now()->subMinute()->toIso8601String(),
    ])]);
    $switches = app(PlatformSwitches::class);
    $switches->set('x', false);
    $switches->setForPerson('x', $picked->space->user, true);

    $this->artisan('analytics:fetch')->assertSuccessful();

    Queue::assertPushed(FetchPostAnalytics::class, 1);
    Queue::assertPushed(FetchPostAnalytics::class, fn ($job) => $job->account->is($picked));

    app(OAuthManager::class)->ensureFreshToken($picked);

    expect(json_decode($picked->fresh()->session, true)['access_token'])->toBe('renewed')
        ->and(fn () => app(OAuthManager::class)->ensureFreshToken($other))
        ->toThrow(OAuthRefreshException::class, 'X is not available right now');
});

test('the scheduled commands include the accounts of a user who was given the platform', function (string $command, ?string $job) {
    Queue::fake();
    Http::fake(['graph.threads.net/*' => Http::response(['access_token' => 'renewed', 'expires_in' => 5184000])]);

    [$picked, $other] = Account::factory()->threads()->count(2)->create(['session' => json_encode([
        'access_token' => 'old',
        'expires_at' => now()->addDay()->toIso8601String(),
    ])]);
    $switches = app(PlatformSwitches::class);
    $switches->set('threads', false);
    $switches->setForPerson('threads', $picked->space->user, true);

    $this->artisan($command)->assertSuccessful();

    if ($job !== null) {
        Queue::assertPushed($job, 1);
        Queue::assertPushed($job, fn ($pushed) => $pushed->account->is($picked));

        return;
    }

    $token = fn (Account $account) => json_decode($account->fresh()->session, true)['access_token'];
    expect($token($picked))->toBe('renewed')->and($token($other))->toBe('old');
})->with([
    ['inbox:sync', SyncAccountComments::class],
    ['posts:import-recent', ImportRecentPosts::class],
    ['oauth:refresh', null],
]);
