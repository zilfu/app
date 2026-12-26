<?php

use App\Models\User;
use App\Services\MetaConversionsApi;
use App\Support\CookieConsent;
use Illuminate\Http\Client\Request;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Http;
use Laravel\Socialite\Socialite;
use Laravel\Socialite\Two\User as SocialiteUser;

beforeEach(function () {
    config([
        'telemetry.meta_pixel_id' => '1234567890',
        'services.meta_conversions_api' => ['token' => 'test-token', 'graph_version' => 'v26.0', 'test_event_code' => null],
    ]);

    Http::fake(['graph.facebook.com/*' => Http::response(['events_received' => 1])]);
});

function signUp(?bool $marketing): void
{
    if ($marketing !== null) {
        chooseMarketing($marketing);
    }

    test()->withUnencryptedCookies(['_fbp' => 'fb.1.123.browser', '_fbc' => 'fb.1.123.click'])->post('/signup', [
        'name' => 'Test User',
        'email' => 'New.User@Example.com',
        'password' => 'password123',
    ])->assertRedirect('/paywall');
}

function chooseMarketing(bool $allowed = true): void
{
    test()->withUnencryptedCookie(CookieConsent::name(), json_encode([
        'v' => CookieConsent::version(),
        'analytics' => false,
        'marketing' => $allowed,
        'ts' => now()->getTimestampMs(),
    ]));
}

function fakeGoogleUser(): void
{
    Socialite::fake('google', (new SocialiteUser)->map([
        'id' => 'google-123',
        'name' => 'Jane Doe',
        'email' => 'jane@example.com',
    ]));
}

it('reports an email sign-up under the id the browser gives the pixel', function () {
    signUp(marketing: true);

    $user = User::sole();

    Http::assertSentCount(1);
    Http::assertSent(function (Request $request) use ($user) {
        $event = $request->data()['data'][0];

        // Sentry records request URLs, so the token may only be in the body.
        return $request->url() === 'https://graph.facebook.com/v26.0/1234567890/events'
            && $request['access_token'] === 'test-token'
            && ! isset($request['test_event_code'])
            && $event['event_name'] === 'CompleteRegistration'
            && $event['event_id'] === session('ph_events')[0]['id']
            && $event['event_source_url'] === url('/signup')
            && $event['user_data']['em'] === hash('sha256', 'new.user@example.com')
            && $event['user_data']['external_id'] === hash('sha256', (string) $user->id)
            && $event['user_data']['client_ip_address'] === '127.0.0.1'
            && $event['user_data']['fbp'] === 'fb.1.123.browser'
            && $event['user_data']['fbc'] === 'fb.1.123.click';
    });
});

it('sends nothing without marketing consent', function (?bool $marketing) {
    signUp($marketing);

    expect(session('ph_events'))->toHaveCount(1);
    Http::assertNothingSent();
})->with(['rejected' => false, 'not asked' => null]);

it('sends nothing without a pixel or a token', function (string $key) {
    config([$key => '']);

    signUp(marketing: true);

    Http::assertNothingSent();
})->with(['telemetry.meta_pixel_id', 'services.meta_conversions_api.token']);

it('reports a first Google sign-up without the sign-in code in its address', function () {
    fakeGoogleUser();
    chooseMarketing();

    $this->get('/auth/google/callback?code=secret-code&state=state')->assertRedirect('/paywall');

    Http::assertSent(fn (Request $request) => $request->data()['data'][0]['event_source_url'] === url('/auth/google/callback')
        && ! str_contains($request->body(), 'secret-code'));
});

it('does not report a returning Google login', function (?string $googleId) {
    User::factory()->create(['email' => 'jane@example.com', 'google_id' => $googleId]);
    fakeGoogleUser();
    chooseMarketing();

    $this->get('/auth/google/callback')->assertRedirect('/dashboard');

    Http::assertNothingSent();
})->with(['same Google account' => 'google-123', 'email account linked to Google' => null]);

it('leaves out unknown fields and sends the test code when set', function () {
    config(['services.meta_conversions_api.test_event_code' => 'TEST123']);

    app(MetaConversionsApi::class)->completeRegistration([
        'event_id' => 'event-1',
        'event_time' => 1_700_000_000,
        'email' => 'person@example.com',
        'user_id' => 7,
        'fbc' => null,
        'source_url' => 'https://app.example/signup',
    ]);

    Http::assertSent(fn (Request $request) => $request['test_event_code'] === 'TEST123'
        && array_keys($request->data()['data'][0]['user_data']) === ['em', 'external_id']);
});

it('fails when Meta refuses the event, so the queue retries it', function () {
    Http::swap(new Illuminate\Http\Client\Factory);
    Http::fake(['graph.facebook.com/*' => Http::response(['error' => ['message' => 'Invalid token']], 400)]);

    app(MetaConversionsApi::class)->completeRegistration([
        'event_id' => 'event-1',
        'event_time' => 1_700_000_000,
        'email' => 'person@example.com',
        'user_id' => 7,
        'source_url' => 'https://app.example/signup',
    ]);
})->throws(RequestException::class);
