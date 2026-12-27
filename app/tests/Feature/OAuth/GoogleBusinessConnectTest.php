<?php

use App\Exceptions\OAuthConnectRefusedException;
use App\Models\Account;
use App\Models\Space;
use App\Services\OAuth\Drivers\GoogleBusinessDriver;
use App\Services\OAuth\OAuthManager;
use App\Services\OAuth\OAuthState;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Testing\TestResponse;

/**
 * Fake a Google login with these profiles, by the Google account that holds
 * them. The first one is the person's own.
 *
 * @param  array<string, list<array<string, mixed>>>  $locations
 */
function fakeGoogleBusinessLogin(array $locations): void
{
    $fakes = [
        'https://oauth2.googleapis.com/token' => Http::response([
            'access_token' => 'gb-access-token',
            'expires_in' => 3599,
            'refresh_token' => 'gb-refresh-token',
            'scope' => 'https://www.googleapis.com/auth/business.manage',
        ]),
        'https://mybusinessaccountmanagement.googleapis.com/v1/accounts*' => Http::response([
            'accounts' => array_map(
                fn (string $name): array => ['name' => $name, 'accountName' => 'Rosa Bianchi'],
                array_keys($locations),
            ),
        ]),
    ];

    foreach ($locations as $account => $items) {
        $fakes["https://mybusinessbusinessinformation.googleapis.com/v1/{$account}/locations*"] = Http::response(['locations' => $items]);
    }

    Http::fake($fakes);
}

function finishGoogleBusinessConnect(Space $space, ?string $reconnectSid = null): TestResponse
{
    $state = OAuthState::encode('google_business', $space->id, $space->user->id, null, null, $reconnectSid);

    return test()->actingAs($space->user)
        ->withCookie('space_id', (string) $space->id)
        ->get('/oauth/callback?code='.uniqid().'&state='.urlencode($state));
}

it('sends people to google for the business profile permission only', function () {
    $space = Space::factory()->create();

    $location = $this->actingAs($space->user)
        ->withCookie('space_id', (string) $space->id)
        ->get('/oauth/redirect?social=google_business')
        ->headers->get('Location');

    parse_str((string) parse_url((string) $location, PHP_URL_QUERY), $params);

    expect($location)->toStartWith('https://accounts.google.com/o/oauth2/v2/auth?')
        ->and($params['client_id'])->toBe('test-google-business-client-id')
        ->and($params['scope'])->toBe('https://www.googleapis.com/auth/business.manage')
        ->and($params['access_type'])->toBe('offline');
});

it('stays hidden until its keys are set', function () {
    disableSocial('google_business');

    $space = Space::factory()->create();

    $this->actingAs($space->user)
        ->withCookie('space_id', (string) $space->id)
        ->get('/oauth/redirect?social=google_business')
        ->assertRedirect(route('settings.accounts'))
        ->assertSessionHas('oauth_error', 'Google Business Profile is not available yet.');
});

it('names the env variables it needs in the backoffice', function () {
    config(['services.google_business' => []]);

    expect(app(OAuthManager::class)->missingEnv('google_business'))->toBe([
        'GOOGLE_BUSINESS_CLIENT_ID',
        'GOOGLE_BUSINESS_CLIENT_SECRET',
        'GOOGLE_BUSINESS_REDIRECT_URI',
    ]);
});

it('connects the only profile of a login right away', function () {
    $space = Space::factory()->create();
    fakeGoogleBusinessLogin(['accounts/100' => [['name' => 'locations/1', 'title' => 'Rosa Bakery']]]);

    finishGoogleBusinessConnect($space)->assertSessionHas('oauth_success');

    $account = $space->accounts()->sole();
    $session = json_decode($account->session, true);

    expect($account->social)->toBe('google_business')
        ->and($account->sid)->toBe('locations/1')
        ->and($account->display_name)->toBe('Rosa Bakery')
        ->and($session)->toMatchArray([
            'login' => 'accounts/100',
            'account' => 'accounts/100',
            'access_token' => 'gb-access-token',
            'refresh_token' => 'gb-refresh-token',
        ]);
});

it('lets people choose between the profiles of every group they manage', function () {
    $space = Space::factory()->create();
    fakeGoogleBusinessLogin([
        'accounts/100' => [['name' => 'locations/1', 'title' => 'Rosa Bakery']],
        'accounts/200' => [
            ['name' => 'locations/1', 'title' => 'Rosa Bakery'],
            ['name' => 'locations/2', 'title' => 'Client Gym'],
        ],
    ]);

    $import = finishGoogleBusinessConnect($space)->headers->get('Location');
    $pages = Cache::get('oauth_import:'.basename($import))['pages'];

    expect(array_column($pages, 'id'))->toBe(['locations/1', 'locations/2']);

    $this->post($import, ['selected_sids' => ['locations/2']])->assertRedirect();

    $account = $space->accounts()->sole();

    expect($account->display_name)->toBe('Client Gym')
        ->and(json_decode($account->session, true))->toMatchArray(['login' => 'accounts/100', 'account' => 'accounts/200']);
});

it('adds the address to profiles with the same name', function () {
    fakeGoogleBusinessLogin(['accounts/100' => [
        ['name' => 'locations/1', 'title' => 'Rosa Bakery', 'storefrontAddress' => ['addressLines' => ['Via Roma 1'], 'locality' => 'Milano']],
        ['name' => 'locations/2', 'title' => 'Rosa Bakery', 'storefrontAddress' => ['locality' => 'Torino']],
        ['name' => 'locations/3', 'title' => 'Rosa Bakery'],
        ['name' => 'locations/4', 'title' => 'Rosa Catering', 'storefrontAddress' => ['locality' => 'Milano']],
    ]]);

    $pages = (new GoogleBusinessDriver)->exchange('code')['pages'];

    expect(array_column($pages, 'name'))->toBe([
        'Rosa Bakery (Via Roma 1, Milano)',
        'Rosa Bakery (Torino)',
        'Rosa Bakery',
        'Rosa Catering',
    ]);
});

it('reads every page of a long list of profiles', function () {
    Http::fake([
        'https://oauth2.googleapis.com/token' => Http::response([
            'access_token' => 'gb-access-token',
            'expires_in' => 3599,
            'refresh_token' => 'gb-refresh-token',
        ]),
        'https://mybusinessaccountmanagement.googleapis.com/v1/accounts*' => Http::response(['accounts' => [['name' => 'accounts/100']]]),
        'https://mybusinessbusinessinformation.googleapis.com/v1/accounts/100/locations*' => Http::sequence()
            ->push(['locations' => [['name' => 'locations/1', 'title' => 'One']], 'nextPageToken' => 'more'])
            ->push(['locations' => [['name' => 'locations/2', 'title' => 'Two']]]),
    ]);

    expect(array_column((new GoogleBusinessDriver)->exchange('code')['pages'], 'name'))->toBe(['One', 'Two']);

    Http::assertSent(fn ($request) => ($request->data()['pageToken'] ?? null) === 'more');
});

it('refuses a login without a profile', function () {
    fakeGoogleBusinessLogin(['accounts/100' => []]);

    (new GoogleBusinessDriver)->exchange('code');
})->throws(OAuthConnectRefusedException::class, 'This Google account does not manage a Google Business Profile.');

it('only disconnects the lost profiles of the same google login', function () {
    $space = Space::factory()->create();
    Account::factory()->googleBusiness('accounts/100')->for($space)->create(['sid' => 'locations/1']);
    $lost = Account::factory()->googleBusiness('accounts/100')->for($space)->create();
    $otherLogin = Account::factory()->googleBusiness('accounts/900')->for($space)->create();
    fakeGoogleBusinessLogin(['accounts/100' => [['name' => 'locations/1', 'title' => 'Rosa Bakery']]]);

    finishGoogleBusinessConnect($space, 'locations/1');

    expect($lost->fresh()->disconnected_at)->not->toBeNull()
        ->and($otherLogin->fresh()->disconnected_at)->toBeNull();
});

it('lets another manager reconnect a profile', function () {
    $space = Space::factory()->create();
    $account = Account::factory()->googleBusiness('accounts/100')->for($space)->create([
        'sid' => 'locations/1',
        'disconnected_at' => now(),
    ]);
    fakeGoogleBusinessLogin(['accounts/300' => [['name' => 'locations/1', 'title' => 'Rosa Bakery']]]);

    finishGoogleBusinessConnect($space, 'locations/1');

    expect($account->fresh()->disconnected_at)->toBeNull()
        ->and(GoogleBusinessDriver::login($account->fresh()))->toBe('accounts/300');
});

it('keeps the google account of a profile when its token is renewed', function (Closure $renew) {
    Http::fake(['https://oauth2.googleapis.com/token' => Http::response(['access_token' => 'renewed-token', 'expires_in' => 3599])]);

    $account = Account::factory()->googleBusiness('accounts/100')->create();
    $account->update(['session' => json_encode([
        ...json_decode($account->session, true),
        'expires_at' => now()->subMinute()->toIso8601String(),
    ])]);

    $renew($account);

    expect(json_decode($account->fresh()->session, true))->toMatchArray([
        'login' => 'accounts/100',
        'account' => 'accounts/100',
        'access_token' => 'renewed-token',
        'refresh_token' => 'fake-google-business-refresh',
    ]);
})->with([
    'before publishing' => [fn (Account $account) => app(OAuthManager::class)->ensureFreshToken($account)],
    'on the schedule' => [fn () => test()->artisan('oauth:refresh')],
]);
