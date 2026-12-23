<?php

use App\Support\CookieConsent;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;

it('provides consent-gated telemetry configuration and the marketing privacy policy', function () {
    config([
        'app.marketing_url' => 'https://marketing.example/',
        'telemetry' => [
            'posthog' => ['key' => 'phc_key', 'host' => 'https://ph.example'],
            'meta_pixel_id' => '1234567890',
            'sentry_dsn' => 'https://key@sentry.example/1',
            'crisp_website_id' => 'crisp-id',
            'cookie_domain' => 'example',
        ],
    ]);

    $this->get('/signin')
        ->assertOk()
        ->assertSee('window.__ZILFU_TELEMETRY__', false)
        ->assertSee(Illuminate\Support\Js::from([
            'privacyUrl' => 'https://marketing.example/privacy',
            'disabled' => false,
            'clientPage' => false,
            'user' => null,
            'posthogKey' => 'phc_key',
            'posthogHost' => 'https://ph.example',
            'metaPixelId' => '1234567890',
            'sentryDsn' => 'https://key@sentry.example/1',
            'crispWebsiteId' => 'crisp-id',
            'cookieDomain' => 'example',
        ])->toHtml(), false)
        ->assertDontSee('window.__ZILFU_CC__', false)
        ->assertDontSee('connect.facebook.net', false);
});

it('reads the consent contract shared with both browser applications', function () {
    $manifest = json_decode(file_get_contents(base_path('../packages/telemetry/consent.json')), true);

    expect(CookieConsent::name())->toBe($manifest['cookieName'])
        ->and(CookieConsent::version())->toBe($manifest['version']);
});

function marketingAllowedBy(mixed ...$choices): bool
{
    $header = collect($choices)
        ->map(fn (mixed $choice) => CookieConsent::name().'='.rawurlencode(is_string($choice) ? $choice : json_encode($choice)))
        ->implode('; ');

    $request = Request::create('/');
    $request->headers->set('Cookie', $header);

    return CookieConsent::allowsMarketing($request);
}

function consentChoice(array $overrides = []): array
{
    return [
        'v' => CookieConsent::version(),
        'analytics' => true,
        'marketing' => true,
        'ts' => now()->getTimestampMs(),
        ...$overrides,
    ];
}

it('allows marketing only with a valid choice that includes it', function (Closure $choice, bool $allowed) {
    expect(marketingAllowedBy($choice()))->toBe($allowed);
})->with([
    'accepted' => [fn () => consentChoice(), true],
    'rejected' => [fn () => consentChoice(['marketing' => false]), false],
    'never asked' => [fn () => Arr::except(consentChoice(), 'marketing'), false],
    'older version' => [fn () => consentChoice(['v' => CookieConsent::version() - 1]), false],
    'wrong type' => [fn () => consentChoice(['marketing' => 'true']), false],
    'no timestamp' => [fn () => Arr::except(consentChoice(), 'ts'), false],
    'broken json' => [fn () => '{', false],
    'empty' => [fn () => '', false],
]);

it('does not allow marketing without a choice', function () {
    expect(CookieConsent::allowsMarketing(Request::create('/')))->toBeFalse();
});

it('follows the newest choice when a host-only cookie shadows the shared one', function (int $acceptedAt, int $rejectedAt, bool $allowed) {
    $now = now()->getTimestampMs() - 1000;

    expect(marketingAllowedBy(
        consentChoice(['ts' => $now + $acceptedAt]),
        consentChoice(['marketing' => false, 'ts' => $now + $rejectedAt]),
    ))->toBe($allowed);
})->with([
    'rejected later' => [100, 200, false],
    'accepted later' => [200, 100, true],
    'tie' => [100, 100, false],
]);

it('stops allowing marketing when the choice expires', function () {
    $this->freezeTime();
    $maxAge = json_decode(file_get_contents(base_path('../packages/telemetry/consent.json')), true)['maxAgeSeconds'];
    $choice = consentChoice();

    $this->travel($maxAge - 1)->seconds();
    expect(marketingAllowedBy($choice))->toBeTrue();

    $this->travel(1)->seconds();
    expect(marketingAllowedBy($choice))->toBeFalse();
});
