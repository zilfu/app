<?php

use App\Exceptions\OAuthConnectRefusedException;
use App\Exceptions\OAuthRefreshException;
use App\Models\Account;
use App\Models\ConnectLink;
use App\Models\Space;
use App\Models\User;
use App\Services\Bluesky\SigningKey;
use App\Services\LinkPreview\UrlGuard;
use App\Services\OAuth\Drivers\BlueskyDriver;
use App\Services\OAuth\OAuthManager;
use App\Services\OAuth\OAuthState;
use App\Services\OAuth\PlatformSwitches;
use Firebase\JWT\JWK;
use Firebase\JWT\JWT;
use Illuminate\Http\Client\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;

const BLUESKY_DID = 'did:plc:abcdefghijklmnopqrstuvwx';
const BLUESKY_SERVER = 'https://shiitake.example.com';

beforeEach(function () {
    config([
        'app.url' => 'https://zilfu.test',
        'services.bluesky.private_key' => SigningKey::generate()->toString(),
    ]);
    Storage::fake('s3');
    $this->mock(UrlGuard::class)->shouldReceive('assertFetchable')->byDefault();
});

/**
 * Fake Bluesky for a whole connection. Pass answers to replace the usual ones
 * of the same address.
 *
 * @param  array<string, mixed>  $answers
 */
function fakeBluesky(array $answers = []): void
{
    Http::fake([
        'bsky.social/.well-known/oauth-authorization-server' => Http::response([
            'issuer' => 'https://bsky.social',
            'pushed_authorization_request_endpoint' => 'https://bsky.social/oauth/par',
            'authorization_endpoint' => 'https://bsky.social/oauth/authorize',
            'token_endpoint' => 'https://bsky.social/oauth/token',
        ]),
        'bsky.social/oauth/par' => Http::response(['request_uri' => 'urn:test:request', 'expires_in' => 299], 201),
        'bsky.social/oauth/token' => Http::response([
            'access_token' => 'bluesky-token',
            'refresh_token' => 'bluesky-refresh',
            'token_type' => 'DPoP',
            'expires_in' => 3600,
            'scope' => config('services.bluesky.scopes'),
            'sub' => BLUESKY_DID,
        ]),
        'plc.directory/*' => Http::response([
            'id' => BLUESKY_DID,
            'alsoKnownAs' => ['at://acme.example.com'],
            'service' => [[
                'id' => '#atproto_pds',
                'type' => 'AtprotoPersonalDataServer',
                'serviceEndpoint' => BLUESKY_SERVER,
            ]],
        ]),
        'shiitake.example.com/.well-known/oauth-protected-resource' => Http::response([
            'authorization_servers' => ['https://bsky.social'],
        ]),
        'public.api.bsky.app/xrpc/app.bsky.actor.getProfile*' => Http::response([
            'did' => BLUESKY_DID,
            'handle' => 'acme.example.com',
            'displayName' => 'Acme Kitchen',
            'avatar' => 'https://cdn.example.com/avatar.jpg',
        ]),
        'cdn.example.com/avatar.jpg' => Http::response(UploadedFile::fake()->image('avatar.jpg')->getContent()),
        ...$answers,
    ]);
}

/**
 * Check a signed token against the key it names, and get its claims.
 */
function verifiedClaims(string $token, array $jwk): array
{
    JWT::$timestamp = now()->getTimestamp();

    return (array) JWT::decode($token, JWK::parseKey($jwk, 'ES256'));
}

function proofOf(Request $request): array
{
    $proof = $request->header('DPoP')[0];
    $header = json_decode(JWT::urlsafeB64Decode(explode('.', $proof)[0]), true);

    expect($header['typ'])->toBe('dpop+jwt')
        ->and($header['jwk'])->not->toHaveKey('d');

    return ['key' => $header['jwk'], ...verifiedClaims($proof, $header['jwk'])];
}

function startBlueskyConnect(Space $space, string $query = ''): string
{
    test()->actingAs($space->user)
        ->withCookie('space_id', (string) $space->id)
        ->get("/oauth/redirect?social=bluesky{$query}")
        ->assertRedirect('https://bsky.social/oauth/authorize?'.http_build_query([
            'client_id' => 'https://zilfu.test/oauth-client-metadata.json',
            'request_uri' => 'urn:test:request',
        ]));

    return Http::recorded(fn (Request $request) => $request->url() === 'https://bsky.social/oauth/par')->last()[0]['state'];
}

function finishBlueskyConnect(string $state, string $issuer = 'https://bsky.social'): Illuminate\Testing\TestResponse
{
    return test()->get('/oauth/callback?'.http_build_query(['code' => 'test-code', 'state' => $state, 'iss' => $issuer]));
}

it('connects an account through the sign-in page of Bluesky', function () {
    fakeBluesky();
    $space = Space::factory()->create();

    finishBlueskyConnect(startBlueskyConnect($space))
        ->assertRedirect(route('settings.accounts'))
        ->assertSessionHas('oauth_success', 'Account connected successfully.');

    $account = $space->accounts()->sole();
    $session = json_decode($account->session, true);

    expect($account->only('social', 'sid', 'handler', 'display_name'))->toBe([
        'social' => 'bluesky',
        'sid' => BLUESKY_DID,
        'handler' => 'acme.example.com',
        'display_name' => 'Acme Kitchen',
    ])
        ->and($account->avatar)->not->toBeNull()
        ->and($account->scope_state['granted'])->toBe(explode(' ', config('services.bluesky.scopes')))
        ->and($session)->toMatchArray([
            'access_token' => 'bluesky-token',
            'refresh_token' => 'bluesky-refresh',
            'server' => BLUESKY_SERVER,
        ]);

    // Later requests must be signed with the key that the token was issued to.
    [$request] = Http::recorded(fn (Request $request) => $request->url() === 'https://bsky.social/oauth/token')->first();

    expect(SigningKey::fromString($session['signing_key'])->publicJwk())->toBe(proofOf($request)['key']);
});

it('signs the sign-in request and proves which app sent it', function () {
    fakeBluesky();
    startBlueskyConnect(Space::factory()->create());

    [$request] = Http::recorded(fn (Request $request) => $request->url() === 'https://bsky.social/oauth/par')->first();

    $metadata = $this->get('/oauth-client-metadata.json')->json();
    $assertion = verifiedClaims($request['client_assertion'], $metadata['jwks']['keys'][0]);

    expect($request->data())->toMatchArray([
        'client_id' => $metadata['client_id'],
        'redirect_uri' => $metadata['redirect_uris'][0],
        'scope' => $metadata['scope'],
        'response_type' => 'code',
        'code_challenge_method' => 'S256',
    ])
        ->and($request->data())->not->toHaveKey('login_hint')
        ->and($assertion['iss'])->toBe($metadata['client_id'])
        ->and($assertion['sub'])->toBe($metadata['client_id'])
        ->and($assertion['aud'])->toBe('https://bsky.social')
        ->and(proofOf($request))->toMatchArray(['htm' => 'POST', 'htu' => 'https://bsky.social/oauth/par']);
});

it('sends the code verifier that matches the sign-in request', function () {
    fakeBluesky();
    finishBlueskyConnect(startBlueskyConnect(Space::factory()->create()));

    [$start] = Http::recorded(fn (Request $request) => $request->url() === 'https://bsky.social/oauth/par')->first();
    [$exchange] = Http::recorded(fn (Request $request) => $request->url() === 'https://bsky.social/oauth/token')->first();

    expect($exchange['code'])->toBe('test-code')
        ->and(JWT::urlsafeB64Encode(hash('sha256', $exchange['code_verifier'], true)))->toBe($start['code_challenge']);
});

it('repeats a request with the nonce that the server asks for', function () {
    fakeBluesky(['bsky.social/oauth/par' => Http::sequence()
        ->push(['error' => 'use_dpop_nonce'], 400, ['DPoP-Nonce' => 'nonce-1'])
        ->push(['request_uri' => 'urn:test:request'], 201, ['DPoP-Nonce' => 'nonce-2']),
    ]);

    finishBlueskyConnect(startBlueskyConnect(Space::factory()->create()));

    $signed = Http::recorded(fn (Request $request) => $request->hasHeader('DPoP'))
        ->map(fn (array $pair) => [basename($pair[0]->url()), proofOf($pair[0])['nonce'] ?? null]);

    expect($signed->values()->all())->toBe([['par', null], ['par', 'nonce-1'], ['token', 'nonce-2']]);
});

it('fills in the account that is being reconnected', function () {
    fakeBluesky();
    $space = Space::factory()->create();
    $account = Account::factory()->for($space)->bluesky()->create(['sid' => BLUESKY_DID, 'disconnected_at' => now()]);

    $state = startBlueskyConnect($space, "&reconnect={$account->id}");

    [$request] = Http::recorded(fn (Request $request) => $request->url() === 'https://bsky.social/oauth/par')->first();
    expect($request['login_hint'])->toBe(BLUESKY_DID);

    finishBlueskyConnect($state)->assertSessionHas('oauth_success');

    expect($account->fresh()->disconnected_at)->toBeNull()
        ->and($space->accounts()->count())->toBe(1);
});

it('says so when Bluesky cannot be reached', function () {
    fakeBluesky(['bsky.social/oauth/par' => Http::response('down', 503)]);
    $space = Space::factory()->create();

    $this->actingAs($space->user)
        ->withCookie('space_id', (string) $space->id)
        ->get('/oauth/redirect?social=bluesky')
        ->assertRedirect(route('settings.accounts'))
        ->assertSessionHas('oauth_error', 'Bluesky could not be reached. Try again in a few minutes.');
});

it('tells a client too when Bluesky cannot be reached', function () {
    fakeBluesky(['bsky.social/oauth/par' => Http::response('down', 503)]);
    $space = Space::factory()->for(User::factory()->gifted())->create();
    [, $token] = ConnectLink::mint($space, $space->user);

    $this->get(route('connect.redirect', [$token, 'bluesky']))
        ->assertRedirect(route('connect.show', $token))
        ->assertSessionHas('connect_error', 'Bluesky could not be reached. Try again in a few minutes.');
});

it('refuses a callback that another server sent', function () {
    fakeBluesky();
    $space = Space::factory()->create();

    finishBlueskyConnect(startBlueskyConnect($space), 'https://evil.example.com')
        ->assertSessionHas('oauth_error', 'Failed to connect account.');

    expect($space->accounts()->exists())->toBeFalse();
    Http::assertNotSent(fn (Request $request) => $request->url() === 'https://bsky.social/oauth/token');
});

it('refuses an account that signs in on another server', function () {
    fakeBluesky(['shiitake.example.com/.well-known/oauth-protected-resource' => Http::response([
        'authorization_servers' => ['https://evil.example.com'],
    ])]);
    $space = Space::factory()->create();

    finishBlueskyConnect(startBlueskyConnect($space))
        ->assertSessionHas('oauth_error', 'Failed to connect account.');

    expect($space->accounts()->exists())->toBeFalse();
});

it('names the permission that was not granted', function () {
    fakeBluesky(['bsky.social/oauth/token' => Http::response([
        'access_token' => 'bluesky-token',
        'expires_in' => 3600,
        'scope' => 'atproto blob:*/* rpc:com.atproto.repo.uploadBlob?aud=*',
        'sub' => BLUESKY_DID,
    ])]);

    finishBlueskyConnect(startBlueskyConnect(Space::factory()->create()))
        ->assertSessionHas('oauth_error', fn (array $error) => str_contains($error['description'], 'Missing permission: Publish posts.'));
});

it('connects an account that has no public profile yet', function () {
    fakeBluesky(['public.api.bsky.app/xrpc/app.bsky.actor.getProfile*' => Http::response(['error' => 'InvalidRequest', 'message' => 'Profile not found'], 400)]);
    $space = Space::factory()->create();

    finishBlueskyConnect(startBlueskyConnect($space))->assertSessionHas('oauth_success');

    expect($space->accounts()->sole()->only('handler', 'display_name'))->toBe([
        'handler' => 'acme.example.com',
        'display_name' => 'acme.example.com',
    ]);
});

it('describes the app in a public file', function () {
    $this->get('/oauth-client-metadata.json')
        ->assertOk()
        ->assertHeader('Content-Type', 'application/json')
        ->assertJson([
            'client_id' => 'https://zilfu.test/oauth-client-metadata.json',
            'client_name' => 'Zilfu',
            'redirect_uris' => ['https://zilfu.test/oauth/callback'],
            'token_endpoint_auth_method' => 'private_key_jwt',
            'dpop_bound_access_tokens' => true,
        ])
        ->assertJsonMissingPath('jwks.keys.0.d');
});

it('keeps the public file up while Bluesky is switched off, so nobody is disconnected', function () {
    app(PlatformSwitches::class)->set('bluesky', false);

    $this->get('/oauth-client-metadata.json')->assertOk();
});

it('stays hidden until the server has a key', function () {
    disableSocial('bluesky');
    $manager = app(OAuthManager::class);

    expect($manager->missingEnv('bluesky'))->toBe(['BLUESKY_PRIVATE_KEY'])
        ->and($manager->isEnabled('bluesky'))->toBeFalse();

    $this->get('/oauth-client-metadata.json')->assertNotFound();
});

it('reports a key it cannot read instead of failing on the visitor', function () {
    config(['services.bluesky.private_key' => 'not-a-key']);
    fakeBluesky();

    expect(fn () => app(BlueskyDriver::class)->getAuthUrl(OAuthState::encode('bluesky', 1, 1)))
        ->toThrow(OAuthConnectRefusedException::class);
});

it('renews a token without losing the key and the server of the account', function () {
    fakeBluesky(['bsky.social/oauth/token' => Http::response([
        'access_token' => 'renewed-token',
        'refresh_token' => 'renewed-refresh',
        'expires_in' => 3600,
        'sub' => BLUESKY_DID,
    ])]);

    $account = Account::factory()->bluesky()->create();
    $before = json_decode($account->session, true);

    // An hour is left, so using the account doesn't renew it.
    app(OAuthManager::class)->ensureFreshToken($account);
    Http::assertNothingSent();

    $this->travel(50)->minutes();
    app(OAuthManager::class)->ensureFreshToken($account);

    expect(json_decode($account->fresh()->session, true))->toMatchArray([
        'access_token' => 'renewed-token',
        'refresh_token' => 'renewed-refresh',
        'signing_key' => $before['signing_key'],
        'server' => $before['server'],
    ]);

    Http::assertSent(fn (Request $request) => $request->url() === 'https://bsky.social/oauth/token'
        && $request['refresh_token'] === 'fake-bluesky-refresh'
        && proofOf($request)['key'] === SigningKey::fromString($before['signing_key'])->publicJwk());
});

it('asks to reconnect only when Bluesky ended the connection', function (int $status, array $body, bool $requiresReconnect) {
    fakeBluesky(['bsky.social/oauth/token' => Http::response($body, $status)]);

    $session = json_decode(Account::factory()->bluesky()->create()->session, true);

    expect(fn () => app(BlueskyDriver::class)->refresh($session))
        ->toThrow(fn (OAuthRefreshException $e) => expect($e->requiresReconnect)->toBe($requiresReconnect));
})->with([
    'spent or revoked token' => [400, ['error' => 'invalid_grant'], true],
    'unreadable client file' => [400, ['error' => 'invalid_client_metadata'], false],
    'outage' => [503, [], false],
]);
