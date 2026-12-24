<?php

use App\Jobs\ReportSubscriptionToMeta;
use App\Models\AdAttribution;
use App\Models\User;
use App\Support\CookieConsent;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Laravel\Cashier\Events\WebhookHandled;

beforeEach(function () {
    config([
        'telemetry.meta_pixel_id' => '1234567890',
        'services.meta_conversions_api' => ['token' => 'test-token', 'graph_version' => 'v26.0', 'test_event_code' => null],
    ]);

    Http::fake(['graph.facebook.com/*' => Http::response(['events_received' => 1])]);
});

function customerFromAd(): User
{
    $user = User::factory()->create(['email' => 'Paying.User@Example.com', 'stripe_id' => 'cus_ad_test']);

    AdAttribution::query()->create(['user_id' => $user->id, 'fbp' => 'fb.1.123.browser', 'fbc' => 'fb.1.123.click']);

    return $user;
}

/** @param  array<string, mixed>  $invoice */
function invoicePaid(array $invoice = []): void
{
    Event::dispatch(new WebhookHandled([
        'type' => 'invoice.payment_succeeded',
        'data' => ['object' => [
            'id' => 'in_first',
            'object' => 'invoice',
            'customer' => 'cus_ad_test',
            'amount_paid' => 1900,
            'currency' => 'usd',
            'status_transitions' => ['paid_at' => 1_798_700_000],
            ...$invoice,
        ]],
    ]));
}

function marketingCookie(bool $allowed): string
{
    return json_encode([
        'v' => CookieConsent::version(),
        'analytics' => true,
        'marketing' => $allowed,
        'ts' => now()->getTimestampMs(),
    ]);
}

it('keeps what the payment report needs from a sign-up with marketing consent', function () {
    $this->withUnencryptedCookies([
        '_fbp' => 'fb.1.123.browser',
        '_fbc' => 'fb.1.123.click',
        CookieConsent::name() => marketingCookie(true),
    ])->post('/signup', ['name' => 'Test User', 'email' => 'new@example.com', 'password' => 'password123']);

    expect(AdAttribution::sole())
        ->user_id->toBe(User::sole()->id)
        ->fbp->toBe('fb.1.123.browser')
        ->fbc->toBe('fb.1.123.click');
});

it('keeps nothing from a sign-up without marketing consent', function () {
    $this->withUnencryptedCookies(['_fbc' => 'fb.1.123.click', CookieConsent::name() => marketingCookie(false)])
        ->post('/signup', ['name' => 'Test User', 'email' => 'new@example.com', 'password' => 'password123']);

    expect(User::count())->toBe(1)->and(AdAttribution::count())->toBe(0);
});

it('reports the first payment with its amount, and only that one', function () {
    $user = customerFromAd();

    invoicePaid();
    invoicePaid();
    invoicePaid(['id' => 'in_second']);

    Http::assertSentCount(1);
    Http::assertSent(function (Request $request) use ($user) {
        return $request->data()['data'][0] === [
            'event_name' => 'Subscribe',
            'event_time' => 1_798_700_000,
            'event_id' => 'in_first',
            'action_source' => 'system_generated',
            'custom_data' => ['value' => 19.0, 'currency' => 'USD'],
            'user_data' => [
                'em' => hash('sha256', 'paying.user@example.com'),
                'external_id' => hash('sha256', (string) $user->id),
                'fbp' => 'fb.1.123.browser',
                'fbc' => 'fb.1.123.click',
            ],
        ];
    });
});

it('waits for real money when the free trial starts with a zero invoice', function () {
    customerFromAd();

    invoicePaid(['id' => 'in_trial', 'amount_paid' => 0]);
    Http::assertNothingSent();

    invoicePaid();
    Http::assertSentCount(1);
});

it('reads currencies without cents', function () {
    customerFromAd();

    invoicePaid(['amount_paid' => 2900, 'currency' => 'jpy']);

    Http::assertSent(fn (Request $request) => $request->data()['data'][0]['custom_data'] == ['value' => 2900, 'currency' => 'JPY']);
});

it('reports nothing for a customer who never allowed marketing', function () {
    User::factory()->create(['stripe_id' => 'cus_ad_test']);

    invoicePaid();

    Http::assertNothingSent();
});

it('reports nothing once Meta would no longer credit an ad, and prunes the row', function () {
    customerFromAd();
    $this->travel(AdAttribution::KEPT_FOR_DAYS)->days();

    invoicePaid();
    Http::assertNothingSent();

    $this->artisan('model:prune', ['--model' => [AdAttribution::class]]);
    expect(AdAttribution::count())->toBe(0);
});

it('keeps the row when the report cannot be queued, so the retry sends it', function () {
    customerFromAd();
    Queue::shouldReceive('connection')->once()->andThrow(new RuntimeException('Queue is down'));

    expect(fn () => invoicePaid())->toThrow(RuntimeException::class, 'Queue is down');
    expect(AdAttribution::count())->toBe(1);
});

it('forgets the sign-up when its user refuses marketing cookies', function () {
    $user = customerFromAd();

    $this->actingAs($user)->withUnencryptedCookie(CookieConsent::name(), marketingCookie(false))->get('/posts');

    invoicePaid();

    expect(AdAttribution::count())->toBe(0);
    Http::assertNothingSent();
});

it('keeps the sign-up while consent stands, or when nothing says otherwise', function (?bool $allowed) {
    $user = customerFromAd();

    if ($allowed !== null) {
        $this->withUnencryptedCookie(CookieConsent::name(), marketingCookie($allowed));
    }

    $this->actingAs($user)->get('/posts');

    expect(AdAttribution::count())->toBe(1);
})->with(['allowed' => true, 'a browser that was never asked' => null]);

it("leaves a customer's choice alone when an admin looks at their account", function () {
    $user = customerFromAd();

    $this->actingAs($user)
        ->withSession(['impersonate_admin_id' => User::factory()->create()->id])
        ->withUnencryptedCookie(CookieConsent::name(), marketingCookie(false))
        ->get('/posts');

    expect(AdAttribution::count())->toBe(1);
});

it('encrypts the queued report, which carries the email', function () {
    expect(new ReportSubscriptionToMeta([]))->toBeInstanceOf(Illuminate\Contracts\Queue\ShouldBeEncrypted::class);
});
