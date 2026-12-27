<?php

use App\Exceptions\OAuthRefreshException;
use App\Jobs\FetchPostAnalytics;
use App\Models\Account;
use App\Models\Space;
use App\Models\User;
use App\Services\OAuth\OAuthManager;
use App\Services\OAuth\PlatformSwitches;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;

/**
 * @return array<string, array{id: string, enabled: bool, missing_env: list<string>}>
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

    expect($platforms['x'])->toBe(['id' => 'x', 'enabled' => true, 'missing_env' => ['X_CLIENT_ID', 'X_REDIRECT_URI']])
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
            ->assertSessionHas('success', 'Threads is now off.');
    }

    expect(app(OAuthManager::class)->isEnabled('threads'))->toBeFalse()
        ->and(app(OAuthManager::class)->isEnabled('instagram'))->toBeTrue()
        ->and(backofficePlatforms()['threads'])->toBe(['id' => 'threads', 'enabled' => false, 'missing_env' => []]);

    $this->actingAs($admin)
        ->post('/backoffice/platforms/threads', ['enabled' => true])
        ->assertRedirect()
        ->assertSessionHas('success', 'Threads is now on.');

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
});

test('non-admin users cannot see or change platforms', function () {
    $user = User::factory()->create();

    $this->actingAs($user)->get('/backoffice/platforms')->assertForbidden();
    $this->actingAs($user)->post('/backoffice/platforms/threads', ['enabled' => false])->assertForbidden();

    expect(app(OAuthManager::class)->isEnabled('threads'))->toBeTrue();
});
