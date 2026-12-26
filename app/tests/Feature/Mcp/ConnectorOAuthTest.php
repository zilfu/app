<?php

use App\Models\User;
use Illuminate\Support\Facades\Exceptions;
use Laravel\Passport\Client;
use Laravel\Passport\Passport;
use League\OAuth2\Server\Exception\OAuthServerException;

it('tells an unauthenticated caller where to go and authorize', function () {
    $response = mcpCall()->assertUnauthorized();

    expect($response->headers->get('WWW-Authenticate'))
        ->toContain('resource_metadata=')
        ->toContain('/.well-known/oauth-protected-resource/mcp/social-media');
});

it('publishes protected resource metadata for the MCP endpoint', function () {
    $this->getJson('/.well-known/oauth-protected-resource/mcp/social-media')
        ->assertOk()
        ->assertJson([
            'resource' => url('/mcp/social-media'),
            'authorization_servers' => [url('/')],
            'scopes_supported' => ['mcp:use'],
        ]);
});

it('publishes authorization server metadata pointing at Passport', function () {
    $this->getJson('/.well-known/oauth-authorization-server')
        ->assertOk()
        ->assertJson([
            'issuer' => url('/'),
            'authorization_endpoint' => url('/oauth/authorize'),
            'token_endpoint' => url('/oauth/token'),
            'registration_endpoint' => url('/oauth/register'),
            'code_challenge_methods_supported' => ['S256'],
            'grant_types_supported' => ['authorization_code', 'refresh_token'],
            'scopes_supported' => ['mcp:use'],
        ]);
});

it('registers a public client for a connector that asks', function () {
    $response = $this->postJson('/oauth/register', [
        'client_name' => 'Claude',
        'redirect_uris' => ['https://claude.ai/api/mcp/auth_callback'],
    ])->assertCreated();

    $response->assertJson([
        'redirect_uris' => ['https://claude.ai/api/mcp/auth_callback'],
        'scope' => 'mcp:use',
        'token_endpoint_auth_method' => 'none',
    ]);

    expect(Client::query()->find($response->json('client_id')))
        ->not->toBeNull()
        ->name->toBe('Claude');
});

it('registers every assistant we support', function (string $name, array $redirectUris) {
    $this->postJson('/oauth/register', [
        'client_name' => $name,
        'redirect_uris' => $redirectUris,
    ])->assertCreated();
})->with([
    ['Claude', ['https://claude.com/api/mcp/auth_callback']],
    ['ChatGPT', ['https://chatgpt.com/connector/oauth/abc123']],
    ['ChatGPT', ['https://chatgpt.com/connector_platform_oauth_redirect']],
    ['Claude Code', ['http://localhost:54142/callback']],
    ['Codex', ['http://127.0.0.1:46829/callback']],
    ['Cursor', [
        'cursor://anysphere.cursor-mcp/oauth/callback',
        'https://www.cursor.com/agents/mcp/oauth/callback',
        'http://localhost:8787/callback',
    ]],
    ['Visual Studio Code', ['http://127.0.0.1:33418/', 'https://vscode.dev/redirect', 'https://insiders.vscode.dev/redirect']],
    ['Warp', ['warp://mcp/oauth2callback']],
]);

it('refuses an address that only looks like one we serve', function (string $redirectUri) {
    $this->postJson('/oauth/register', [
        'client_name' => 'Claude',
        'redirect_uris' => ['https://claude.ai/api/mcp/auth_callback', $redirectUri],
    ])->assertStatus(400);

    expect(Client::query()->count())->toBe(0);
})->with([
    'https://claude.ai.attacker.example/callback',
    'https://claude.ai@attacker.example/callback',
    'http://localhost.attacker.example/callback',
    'http://chatgpt.com/connector/oauth/abc123',
    'javascript://claude.ai/%0aalert(1)',
]);

it('lets the pages of claude and chatgpt call the server, and no other site', function (string $origin, int $status) {
    Passport::actingAs(User::factory()->create(), ['mcp:use']);

    mcpCall(['Origin' => $origin])->assertStatus($status);
})->with([
    ['https://claude.ai', 200],
    ['https://chatgpt.com', 200],
    ['https://attacker.example', 403],
]);

it('refuses to register a client pointing anywhere we do not serve', function () {
    $this->postJson('/oauth/register', [
        'client_name' => 'Not Claude',
        'redirect_uris' => ['https://attacker.example/callback'],
    ])
        ->assertStatus(400)
        ->assertJson(['error' => 'invalid_redirect_uri']);

    expect(Client::query()->count())->toBe(0);
});

it('still accepts the personal access tokens every existing client uses', function () {
    $user = User::factory()->create();
    $token = $user->createToken('cli')->plainTextToken;

    mcpCall(['Authorization' => 'Bearer '.$token])->assertOk();

    expect(mcpSessionEmail(['Authorization' => 'Bearer '.$token]))->toBe($user->email);
    expect($user->fresh()->last_activity_at)->not->toBeNull();
});

it('accepts an OAuth access token', function () {
    $user = User::factory()->create();

    Passport::actingAs($user, ['mcp:use']);

    mcpCall()->assertOk();

    expect(mcpSessionEmail())->toBe($user->email);
    expect($user->fresh()->last_activity_at)->not->toBeNull();
});

it('refuses an OAuth access token without the MCP scope', function () {
    Passport::actingAs(User::factory()->create());

    mcpCall()->assertForbidden();
});

it('refuses a malformed token without reporting it as an error', function () {
    Exceptions::fake();

    mcpCall(['Authorization' => 'Bearer not-a-token'])->assertUnauthorized();

    Exceptions::assertNotReported(OAuthServerException::class);
});

it('still reports an OAuth failure on our side', function () {
    Exceptions::fake();

    report(OAuthServerException::serverError('Signing key unreadable'));

    Exceptions::assertReported(OAuthServerException::class);
});

it('knows the mcp:use scope without reading the route file', function () {
    expect(Passport::scopes()->pluck('id')->all())->toContain('mcp:use');
});
