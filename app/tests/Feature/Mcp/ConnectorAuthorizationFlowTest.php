<?php

use App\Models\User;
use Laravel\Socialite\Socialite;
use Laravel\Socialite\Two\User as SocialiteUser;

function registerConnectorClient(string $redirectUri = 'https://claude.ai/api/mcp/auth_callback'): string
{
    return test()->postJson('/oauth/register', [
        'client_name' => 'Claude',
        'redirect_uris' => [$redirectUri],
    ])->assertCreated()->json('client_id');
}

function pkceChallenge(string $verifier): string
{
    return rtrim(strtr(base64_encode(hash('sha256', $verifier, true)), '+/', '-_'), '=');
}

it('carries a connector from consent through to a working token', function () {
    $user = User::factory()->create();
    $clientId = registerConnectorClient();
    $verifier = str_repeat('a', 64);
    $redirectUri = 'https://claude.ai/api/mcp/auth_callback';

    $query = http_build_query([
        'client_id' => $clientId,
        'redirect_uri' => $redirectUri,
        'response_type' => 'code',
        'scope' => 'mcp:use',
        'state' => 'connector-state',
        'code_challenge' => pkceChallenge($verifier),
        'code_challenge_method' => 'S256',
    ]);

    $this->actingAs($user)
        ->get('/oauth/authorize?'.$query)
        ->assertOk()
        ->assertSee('Claude')
        ->assertSee('Read and write your posts, accounts, schedule and analytics');

    $approval = $this->actingAs($user)->post('/oauth/authorize', [
        'auth_token' => session('authToken'),
    ])->assertRedirectContains($redirectUri);

    $location = $approval->headers->get('Location');
    parse_str(parse_url($location, PHP_URL_QUERY), $params);

    expect($params['state'])->toBe('connector-state')
        ->and($params)->toHaveKey('code');

    $tokens = $this->postJson('/oauth/token', [
        'grant_type' => 'authorization_code',
        'client_id' => $clientId,
        'redirect_uri' => $redirectUri,
        'code_verifier' => $verifier,
        'code' => $params['code'],
    ])->assertOk()->json();

    expect($tokens)->toHaveKeys(['access_token', 'refresh_token', 'expires_in'])
        ->and($tokens['expires_in'])->toBeLessThanOrEqual(3600);

    expect(mcpSessionEmail(['Authorization' => 'Bearer '.$tokens['access_token']]))
        ->toBe($user->email);

    $refreshed = $this->postJson('/oauth/token', [
        'grant_type' => 'refresh_token',
        'client_id' => $clientId,
        'refresh_token' => $tokens['refresh_token'],
        'scope' => 'mcp:use',
    ])->assertOk()->json();

    expect(mcpSessionEmail(['Authorization' => 'Bearer '.$refreshed['access_token']]))
        ->toBe($user->email);
});

it('refuses the code to a caller that cannot prove it started the flow', function () {
    $user = User::factory()->create();
    $clientId = registerConnectorClient();
    $redirectUri = 'https://claude.ai/api/mcp/auth_callback';

    $this->actingAs($user)->get('/oauth/authorize?'.http_build_query([
        'client_id' => $clientId,
        'redirect_uri' => $redirectUri,
        'response_type' => 'code',
        'scope' => 'mcp:use',
        'code_challenge' => pkceChallenge(str_repeat('a', 64)),
        'code_challenge_method' => 'S256',
    ]))->assertOk();

    $location = $this->actingAs($user)->post('/oauth/authorize', [
        'auth_token' => session('authToken'),
    ])->headers->get('Location');

    parse_str(parse_url($location, PHP_URL_QUERY), $params);

    $this->postJson('/oauth/token', [
        'grant_type' => 'authorization_code',
        'client_id' => $clientId,
        'redirect_uri' => $redirectUri,
        'code_verifier' => str_repeat('b', 64),
        'code' => $params['code'],
    ])->assertStatus(400);
});

it('sends a signed-out user to consent by way of sign-in', function () {
    $user = User::factory()->create();
    $clientId = registerConnectorClient();

    $authorizeUrl = '/oauth/authorize?'.http_build_query([
        'client_id' => $clientId,
        'redirect_uri' => 'https://claude.ai/api/mcp/auth_callback',
        'response_type' => 'code',
        'scope' => 'mcp:use',
        'code_challenge' => pkceChallenge(str_repeat('a', 64)),
        'code_challenge_method' => 'S256',
    ]);

    $this->get($authorizeUrl)->assertRedirect('/signin');

    $response = $this->post('/signin', [
        'email' => $user->email,
        'password' => 'password',
    ])->assertRedirectContains('/oauth/authorize');

    /**
     * Symfony sorts the query string, so compare its parts.
     */
    parse_str(parse_url($response->headers->get('Location'), PHP_URL_QUERY), $params);

    expect($params['client_id'])->toBe($clientId)
        ->and($params['scope'])->toBe('mcp:use')
        ->and($params['redirect_uri'])->toBe('https://claude.ai/api/mcp/auth_callback');
});

it('opens consent as a page of its own after sign-in', function () {
    $authorizeUrl = '/oauth/authorize?'.http_build_query([
        'client_id' => registerConnectorClient(),
        'code_challenge' => pkceChallenge(str_repeat('a', 64)),
        'code_challenge_method' => 'S256',
        'redirect_uri' => 'https://claude.ai/api/mcp/auth_callback',
        'response_type' => 'code',
        'scope' => 'mcp:use',
    ]);

    $this->actingAs(User::factory()->create())
        ->get($authorizeUrl, ['X-Inertia' => 'true'])
        ->assertStatus(409)
        ->assertHeader('X-Inertia-Location', url($authorizeUrl));
});

it('names the assistant by where it returns to, not by what it calls itself', function (string $redirectUri, array $see, array $dontSee) {
    $clientId = test()->postJson('/oauth/register', [
        'client_name' => 'Totally Claude',
        'redirect_uris' => [$redirectUri],
    ])->assertCreated()->json('client_id');

    $this->actingAs(User::factory()->create())
        ->get('/oauth/authorize?'.http_build_query([
            'client_id' => $clientId,
            'redirect_uri' => $redirectUri,
            'response_type' => 'code',
            'scope' => 'mcp:use',
            'code_challenge' => pkceChallenge(str_repeat('a', 64)),
            'code_challenge_method' => 'S256',
        ]))
        ->assertOk()
        ->assertSee($see)
        ->assertDontSee($dontSee);
})->with([
    'a site we know' => ['https://chatgpt.com/connector/oauth/abc', ['Connect ChatGPT to', 'chatgpt.com'], ['Totally Claude', 'a program on your']],
    'a program on the computer' => ['http://localhost:54142/callback', ['Connect Totally Claude to', 'a program on your'], ['You will return to']],
]);

it('returns a new Google user to consent with their free trial started', function () {
    $clientId = registerConnectorClient();
    $authorizeUrl = '/oauth/authorize?'.http_build_query([
        'client_id' => $clientId,
        'redirect_uri' => 'https://claude.ai/api/mcp/auth_callback',
        'response_type' => 'code',
        'scope' => 'mcp:use',
        'code_challenge' => pkceChallenge(str_repeat('a', 64)),
        'code_challenge_method' => 'S256',
    ]);

    $this->get($authorizeUrl)->assertRedirect('/signin');

    Socialite::fake('google', (new SocialiteUser)->map([
        'id' => 'connector-google-user',
        'name' => 'Connector User',
        'email' => 'connector@example.com',
    ]));

    $this->get('/auth/google/callback')->assertRedirect('/paywall');

    $user = User::query()->where('email', 'connector@example.com')->firstOrFail();
    $this->assertAuthenticatedAs($user);

    $this->get('/paywall')->assertRedirect(route('dashboard', ['upgrade' => 'pro']));

    Illuminate\Support\Facades\Queue::fake();
    fakeStripeTrials();
    config(['stripe.prices.pro' => 'price_pro_connector']);

    $location = $this->post('/paywall/trial', [], ['X-Inertia' => 'true'])
        ->assertStatus(409)
        ->headers->get('X-Inertia-Location');

    expect($location)->toContain('/oauth/authorize')
        ->and($user->fresh()->subscription('default')->onTrial())->toBeTrue();

    parse_str(parse_url($location, PHP_URL_QUERY), $params);

    expect($params['client_id'])->toBe($clientId)
        ->and($params['scope'])->toBe('mcp:use')
        ->and($params['redirect_uri'])->toBe('https://claude.ai/api/mcp/auth_callback');
});

it('exchanges a code sent as a form post, the way a connector sends it', function () {
    $user = User::factory()->create();
    $clientId = registerConnectorClient();
    $verifier = str_repeat('a', 64);
    $redirectUri = 'https://claude.ai/api/mcp/auth_callback';

    $this->actingAs($user)->get('/oauth/authorize?'.http_build_query([
        'client_id' => $clientId,
        'redirect_uri' => $redirectUri,
        'response_type' => 'code',
        'scope' => 'mcp:use',
        'code_challenge' => pkceChallenge($verifier),
        'code_challenge_method' => 'S256',
    ]))->assertOk();

    $location = $this->actingAs($user)->post('/oauth/authorize', [
        'auth_token' => session('authToken'),
    ])->headers->get('Location');

    parse_str(parse_url($location, PHP_URL_QUERY), $params);

    /**
     * Connectors send the token request as a form, as RFC 6749 requires.
     */
    $this->post('/oauth/token', [
        'grant_type' => 'authorization_code',
        'client_id' => $clientId,
        'redirect_uri' => $redirectUri,
        'code_verifier' => $verifier,
        'code' => $params['code'],
    ], ['Content-Type' => 'application/x-www-form-urlencoded'])
        ->assertOk()
        ->assertJsonStructure(['access_token', 'refresh_token']);
});

it('rotates the refresh token and retires the one it replaces', function () {
    $user = User::factory()->create();
    $clientId = registerConnectorClient();
    $verifier = str_repeat('a', 64);
    $redirectUri = 'https://claude.ai/api/mcp/auth_callback';

    $this->actingAs($user)->get('/oauth/authorize?'.http_build_query([
        'client_id' => $clientId,
        'redirect_uri' => $redirectUri,
        'response_type' => 'code',
        'scope' => 'mcp:use',
        'code_challenge' => pkceChallenge($verifier),
        'code_challenge_method' => 'S256',
    ]))->assertOk();

    $location = $this->actingAs($user)->post('/oauth/authorize', [
        'auth_token' => session('authToken'),
    ])->headers->get('Location');

    parse_str(parse_url($location, PHP_URL_QUERY), $params);

    $first = $this->postJson('/oauth/token', [
        'grant_type' => 'authorization_code',
        'client_id' => $clientId,
        'redirect_uri' => $redirectUri,
        'code_verifier' => $verifier,
        'code' => $params['code'],
    ])->assertOk()->json();

    $second = $this->postJson('/oauth/token', [
        'grant_type' => 'refresh_token',
        'client_id' => $clientId,
        'refresh_token' => $first['refresh_token'],
    ])->assertOk()->json();

    expect($second['refresh_token'])->not->toBe($first['refresh_token']);

    $replayed = $this->postJson('/oauth/token', [
        'grant_type' => 'refresh_token',
        'client_id' => $clientId,
        'refresh_token' => $first['refresh_token'],
    ]);

    $replayed->assertStatus(400);

    expect($replayed->json('error'))->toBe('invalid_grant');
});
