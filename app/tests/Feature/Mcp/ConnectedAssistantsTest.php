<?php

use App\Models\Space;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Connect an assistant the way one really does, and return its client id with
 * the tokens it got.
 *
 * @return array{client_id: string, access_token: string, refresh_token: string}
 */
function connectAssistant(User $user, string $redirectUri = 'https://claude.ai/api/mcp/auth_callback', string $name = 'Claude'): array
{
    $clientId = test()->postJson('/oauth/register', [
        'client_name' => $name,
        'redirect_uris' => [$redirectUri],
    ])->assertCreated()->json('client_id');

    $verifier = Str::random(64);

    test()->actingAs($user)->get('/oauth/authorize?'.http_build_query([
        'client_id' => $clientId,
        'redirect_uri' => $redirectUri,
        'response_type' => 'code',
        'scope' => 'mcp:use',
        'code_challenge' => rtrim(strtr(base64_encode(hash('sha256', $verifier, true)), '+/', '-_'), '='),
        'code_challenge_method' => 'S256',
    ]))->assertOk();

    $location = test()->post('/oauth/authorize', ['auth_token' => session('authToken')])->headers->get('Location');
    parse_str((string) parse_url($location, PHP_URL_QUERY), $params);

    $tokens = test()->post('/oauth/token', [
        'grant_type' => 'authorization_code',
        'client_id' => $clientId,
        'redirect_uri' => $redirectUri,
        'code_verifier' => $verifier,
        'code' => $params['code'],
    ])->assertOk()->json();

    return ['client_id' => $clientId, ...$tokens];
}

/** A call from the assistant's own servers, which carry no session. */
function callAsAssistant(string $accessToken): Illuminate\Testing\TestResponse
{
    auth()->forgetGuards();
    test()->flushSession();

    return mcpCall(['Authorization' => 'Bearer '.$accessToken]);
}

it('lists what is connected, the last used first', function () {
    $user = User::factory()->create();

    $this->travelTo(now()->startOfSecond());
    $claude = connectAssistant($user);
    $this->travel(5)->minutes();
    $code = connectAssistant($user, 'http://localhost:54142/callback', 'Claude Code (zilfu)');

    $this->actingAs($user)
        ->get('/settings/ai-agents')
        ->assertInertia(fn ($page) => $page
            ->has('assistants', 2)
            ->where('assistants.0', ['id' => $code['client_id'], 'name' => 'Claude Code (zilfu)', 'last_used_at' => now()->toISOString()])
            ->where('assistants.1.id', $claude['client_id'])
            ->where('assistants.1.name', 'Claude')
        );

    $this->actingAs(User::factory()->create())
        ->get('/settings/ai-agents')
        ->assertInertia(fn ($page) => $page->where('assistants', []));
});

it('names each connected assistant once for the sidebar', function () {
    $user = User::factory()->create();
    Space::factory()->create(['user_id' => $user->id]);

    $this->actingAs($user)->get('/posts')
        ->assertInertia(fn ($page) => $page->where('connected_assistants', []));

    connectAssistant($user);
    connectAssistant($user);
    connectAssistant($user, 'https://chatgpt.com/connector/oauth/abc', 'ChatGPT');

    $this->actingAs($user)->get('/posts')
        ->assertInertia(fn ($page) => $page->has('connected_assistants', 2));
});

it('ends one assistant\'s access at once and leaves the others', function () {
    $user = User::factory()->create();
    $claude = connectAssistant($user);
    $chatgpt = connectAssistant($user, 'https://chatgpt.com/connector/oauth/abc', 'ChatGPT');

    $this->actingAs($user)
        ->from('/settings/ai-agents')
        ->delete('/connected-assistants/'.$claude['client_id'])
        ->assertRedirect('/settings/ai-agents');

    $this->get('/settings/ai-agents')->assertInertia(fn ($page) => $page
        ->has('assistants', 1)
        ->where('assistants.0.id', $chatgpt['client_id'])
    );

    callAsAssistant($claude['access_token'])->assertUnauthorized();
    callAsAssistant($chatgpt['access_token'])->assertOk();

    $this->post('/oauth/token', [
        'grant_type' => 'refresh_token',
        'client_id' => $claude['client_id'],
        'refresh_token' => $claude['refresh_token'],
    ])->assertStatus(400)->assertJson(['error' => 'invalid_grant']);
});

it('does not disconnect someone else\'s assistant', function () {
    $claude = connectAssistant(User::factory()->create());

    $this->actingAs(User::factory()->create())->delete('/connected-assistants/'.$claude['client_id']);

    callAsAssistant($claude['access_token'])->assertOk();
});

it('cannot be reached with a token', function () {
    $user = User::factory()->create();
    $claude = connectAssistant($user);
    auth()->forgetGuards();
    $this->flushSession();

    $this->deleteJson('/connected-assistants/'.$claude['client_id'], [], [
        'Authorization' => 'Bearer '.$user->createToken('script')->plainTextToken,
    ])->assertUnauthorized();
});

/**
 * An assistant nobody used for a while holds an expired access token and a
 * refresh token that still works. Purging the first must not end the second.
 */
it('keeps an idle assistant connected through the daily purge', function () {
    $user = User::factory()->create();
    $claude = connectAssistant($user);

    $this->travel(2)->months();
    $this->artisan('passport:purge')->assertSuccessful();

    $this->actingAs($user)->get('/settings/ai-agents')
        ->assertInertia(fn ($page) => $page->has('assistants', 1));

    $renewed = $this->post('/oauth/token', [
        'grant_type' => 'refresh_token',
        'client_id' => $claude['client_id'],
        'refresh_token' => $claude['refresh_token'],
    ])->assertOk()->json();

    callAsAssistant($renewed['access_token'])->assertOk();

    $this->travel(7)->months();
    $this->artisan('passport:purge')->assertSuccessful();

    expect(DB::table('oauth_access_tokens')->count())->toBe(0)
        ->and(DB::table('oauth_refresh_tokens')->count())->toBe(0);
});
