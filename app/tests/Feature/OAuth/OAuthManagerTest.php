<?php

use App\Exceptions\OAuthRefreshException;
use App\Models\Account;
use App\Services\OAuth\OAuthManager;
use Illuminate\Support\Facades\Http;

function expiringXAccount(string $refreshToken = 'fake-x-refresh'): Account
{
    return Account::factory()->x()->create([
        'session' => json_encode([
            'access_token' => 'expiring-x-token',
            'expires_at' => now()->addMinutes(30)->toIso8601String(),
            'refresh_token' => $refreshToken,
        ]),
    ]);
}

it('refreshes an expiring token and stores the rotated session', function () {
    Http::fake([
        'api.x.com/2/oauth2/token' => Http::response([
            'access_token' => 'rotated-token',
            'expires_in' => 7200,
            'refresh_token' => 'rotated-refresh',
        ]),
    ]);

    $account = expiringXAccount();

    app(OAuthManager::class)->ensureFreshToken($account);

    $session = json_decode($account->fresh()->session, true);

    expect($session['access_token'])->toBe('rotated-token')
        ->and($session['refresh_token'])->toBe('rotated-refresh')
        ->and(Carbon\Carbon::parse($session['expires_at'])->isAfter(now()->addHour()))->toBeTrue();
});

it('does not refresh a token that is still valid', function () {
    Http::fake();

    $account = Account::factory()->x()->create([
        'session' => json_encode([
            'access_token' => 'still-valid',
            'expires_at' => now()->addHours(2)->toIso8601String(),
            'refresh_token' => 'fake-x-refresh',
        ]),
    ]);

    app(OAuthManager::class)->ensureFreshToken($account);

    Http::assertNothingSent();
    expect(json_decode($account->fresh()->session, true)['access_token'])->toBe('still-valid');
});

it('does not spend the rotating refresh token twice once the token is fresh', function () {
    // A second refresh would reuse a rotated token and disconnect the account.
    Http::fake([
        'api.x.com/2/oauth2/token' => Http::sequence()
            ->push(['access_token' => 'rotated-token', 'expires_in' => 7200, 'refresh_token' => 'rotated-refresh'])
            ->push(['error' => 'invalid_request'], 400),
    ]);

    $account = expiringXAccount();
    $manager = app(OAuthManager::class);

    $manager->ensureFreshToken($account);
    $manager->ensureFreshToken($account);

    Http::assertSentCount(1);
    expect($account->fresh()->disconnected_at)->toBeNull()
        ->and(json_decode($account->fresh()->session, true)['access_token'])->toBe('rotated-token');
});

it('renews with the refresh token stored last, not the one it was handed', function () {
    // Another process rotated the token after this account was loaded.
    Http::fake([
        'api.x.com/2/oauth2/token' => Http::response([
            'access_token' => 'newest-token',
            'expires_in' => 7200,
            'refresh_token' => 'newest-refresh',
        ]),
    ]);

    $stale = expiringXAccount('spent-refresh');

    Account::find($stale->id)->update([
        'session' => json_encode([
            'access_token' => 'rotated-token',
            'expires_at' => now()->addMinutes(30)->toIso8601String(),
            'refresh_token' => 'rotated-refresh',
        ]),
    ]);

    expect(app(OAuthManager::class)->renew($stale, fn (): bool => true))->toBeTrue();

    Http::assertSent(fn ($request) => $request['refresh_token'] === 'rotated-refresh');
    expect(json_decode($stale->fresh()->session, true)['refresh_token'])->toBe('newest-refresh');
});

it('leaves an account alone that is no longer due once it holds the lock', function () {
    Http::fake();

    expect(app(OAuthManager::class)->renew(expiringXAccount(), fn (): bool => false))->toBeFalse();

    Http::assertNothingSent();
});

it('marks the account disconnected when refresh requires reconnect', function () {
    Http::fake([
        'api.x.com/2/oauth2/token' => Http::response(['error' => 'invalid_request'], 400),
    ]);

    $account = expiringXAccount('dead-x-refresh');

    expect(fn () => app(OAuthManager::class)->ensureFreshToken($account))
        ->toThrow(OAuthRefreshException::class);

    expect($account->fresh()->disconnected_at)->not->toBeNull();
});

it('leaves the account connected on a transient refresh failure', function () {
    Http::fake([
        'api.x.com/2/oauth2/token' => Http::response('upstream error', 500),
    ]);

    $account = expiringXAccount();

    expect(fn () => app(OAuthManager::class)->ensureFreshToken($account))
        ->toThrow(OAuthRefreshException::class);

    expect($account->fresh()->disconnected_at)->toBeNull();
});
