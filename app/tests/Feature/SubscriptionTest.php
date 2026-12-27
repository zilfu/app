<?php

use App\Enums\Plan;
use App\Models\Account;
use App\Models\Space;
use App\Models\User;
use Stripe\Checkout\Session;
use Stripe\Customer;
use Stripe\StripeClient;

beforeEach(function () {
    config([
        'stripe.prices.pro' => 'price_pro_test',
        'stripe.prices.growth' => 'price_growth_test',
        'stripe.prices.business' => 'price_business_test',
        'stripe.prices.scale' => 'price_scale_test',
        // Pinned, because STRIPE_TRIAL_DAYS may be set in the local .env file.
    ]);
});

/**
 * Create a subscription in the given state.
 */
function subscriptionRow(User $user, array $overrides = []): void
{
    $user->subscriptions()->create(array_merge([
        'type' => 'default',
        'stripe_id' => 'sub_test_'.uniqid(),
        'stripe_status' => 'active',
        'stripe_price' => Plan::Pro->priceId(),
        'quantity' => 1,
    ], $overrides));
}

function captureCheckoutOptions(): object
{
    $sessions = new class
    {
        public array $options = [];

        public function create(array $options): Session
        {
            $this->options = $options;

            return Session::constructFrom([
                'object' => 'checkout.session',
                'id' => 'cs_test_123',
                'url' => 'https://checkout.stripe.test/session',
            ]);
        }
    };

    $client = new stdClass;
    $client->customers = new class
    {
        public function retrieve(string $id): Customer
        {
            return Customer::constructFrom(['object' => 'customer', 'id' => $id]);
        }
    };
    $client->checkout = new stdClass;
    $client->checkout->sessions = $sessions;

    app()->bind(StripeClient::class, fn () => $client);

    return $sessions;
}

it('returns subscription state for an unsubscribed user', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->getJson('/api/subscription')
        ->assertOk()
        ->assertJson([
            'subscribed' => false,
            'is_gifted' => false,
            'plan' => 'free',
            'on_grace_period' => false,
            'accounts_used' => 0,
            'max_connectable_accounts' => 2,
            'posts_used_this_month' => 0,
            'monthly_post_limit' => 15,
            'on_trial' => false,
            'trial_ends_at' => null,
            'has_payment_method' => false,
            'past_due' => false,
        ])
        // Deprecated, but kept for existing API clients.
        ->assertJsonPath('trial_eligible', false)
        ->assertJsonPath('trial_days', 7)
        ->assertJsonStructure(['plans' => [['key', 'label', 'account_limit', 'monthly_price_cents']]]);
});

it('returns the matching plan for a subscribed user', function () {
    $user = User::factory()->create();
    subscriptionRow($user, ['stripe_price' => Plan::Business->priceId()]);

    $this->actingAs($user)
        ->getJson('/api/subscription')
        ->assertOk()
        ->assertJson([
            'subscribed' => true,
            'plan' => 'business',
            'max_connectable_accounts' => 100,
            'on_trial' => false,
            'past_due' => false,
        ]);
});

it('reports a trialing subscriber as being on their paid plan', function () {
    $user = User::factory()->create();
    subscriptionRow($user, [
        'stripe_status' => 'trialing',
        'trial_ends_at' => now()->addDays(14),
    ]);

    $response = $this->actingAs($user)
        ->getJson('/api/subscription')
        ->assertOk()
        ->assertJson([
            'subscribed' => true,
            'plan' => 'pro',
            'max_connectable_accounts' => 10,
            'monthly_post_limit' => null,
            'on_trial' => true,
            'past_due' => false,
        ]);

    expect($response->json('trial_ends_at'))->not->toBeNull();
});

it('keeps a past due subscriber on their plan and flags the failed payment', function () {
    $user = User::factory()->create();
    subscriptionRow($user, [
        'stripe_status' => 'past_due',
        'stripe_price' => Plan::Business->priceId(),
        // The trial ended yesterday, and the first charge failed.
        'trial_ends_at' => now()->subDay(),
    ]);

    $this->actingAs($user)
        ->getJson('/api/subscription')
        ->assertOk()
        ->assertJson([
            'subscribed' => true,
            'plan' => 'business',
            'max_connectable_accounts' => 100,
            'on_grace_period' => false,
            'on_trial' => false,
            'past_due' => true,
        ]);
});

it('reports the cardless trial as a trialing Pro subscription with no card', function () {
    $user = User::factory()->withoutPlan()->onFreeTrial()->create();

    $response = $this->actingAs($user)
        ->getJson('/api/subscription')
        ->assertOk()
        ->assertJson([
            'subscribed' => true,
            'plan' => 'pro',
            'max_connectable_accounts' => 10,
            'monthly_post_limit' => null,
            'on_trial' => true,
            'has_payment_method' => false,
        ]);

    expect($response->json('trial_ends_at'))->not->toBeNull();
});

it('reports an expired trial as no plan', function () {
    $user = User::factory()->withoutPlan()->trialEnded()->create();

    $this->actingAs($user)
        ->getJson('/api/subscription')
        ->assertOk()
        ->assertJson(['plan' => 'none', 'subscribed' => false, 'on_trial' => false]);
});

it('attaches no trial to any checkout', function (Plan $plan) {
    $user = User::factory()->create(['stripe_id' => 'cus_test_123']);
    $sessions = captureCheckoutOptions();

    $this->actingAs($user)
        ->postJson('/api/subscription/checkout', ['plan' => $plan->value])
        ->assertOk()
        ->assertJsonPath('checkout_url', 'https://checkout.stripe.test/session');

    expect($sessions->options['line_items'][0]['price'])->toBe($plan->priceId())
        ->and($sessions->options['subscription_data']['trial_period_days'] ?? null)->toBeNull();
})->with([
    'Pro' => [Plan::Pro],
    'Growth' => [Plan::Growth],
    'Business' => [Plan::Business],
    'Scale' => [Plan::Scale],
]);

it('rejects checkout when over the destination plan account limit', function () {
    $space = Space::factory()->create();
    Account::factory()->count(11)->for($space)->create();

    $response = $this->actingAs($space->user)
        ->postJson('/api/subscription/checkout', ['plan' => 'pro'])
        ->assertUnprocessable();

    expect($response->json('message'))->toContain('Disconnect 1 account');
});

/**
 * Both users are also over Pro's limit, so this fails when the guards run in
 * another order.
 */
it('answers an over-cap user with the real reason, not the account cap', function (callable $arrange, string $expected) {
    $space = Space::factory()->create();
    Account::factory()->count(11)->for($space)->create();
    $arrange($space->user);

    $response = $this->actingAs($space->user)
        ->postJson('/api/subscription/checkout', ['plan' => 'pro'])
        ->assertUnprocessable();

    expect($response->json('message'))
        ->toContain($expected)
        ->not->toContain('Disconnect');
})->with([
    'gifted' => [fn (User $user) => $user->forceFill(['is_gifted' => true])->save(), 'Gifted'],
    'already subscribed' => [fn (User $user) => subscriptionRow($user, []), 'already have a subscription'],
]);

it('rejects checkout for a gifted user', function () {
    $user = User::factory()->gifted()->create();

    $response = $this->actingAs($user)
        ->postJson('/api/subscription/checkout', ['plan' => 'pro'])
        ->assertUnprocessable();

    expect($response->json('message'))->toContain('Gifted');
});

it('rejects checkout when a valid subscription already exists', function (array $overrides) {
    $user = User::factory()->create();
    subscriptionRow($user, $overrides);

    $response = $this->actingAs($user)
        ->postJson('/api/subscription/checkout', ['plan' => 'business'])
        ->assertUnprocessable();

    expect($response->json('message'))->toContain('already have a subscription');
})->with([
    'active' => [[]],
    'past due' => [['stripe_status' => 'past_due']],
    'grace period' => [['stripe_status' => 'canceled', 'ends_at' => '+10 days']],
]);

it('lets a trialist check out to upgrade, with no trial attached', function () {
    $user = User::factory()->create(['stripe_id' => 'cus_test_123']);
    subscriptionRow($user, ['stripe_status' => 'trialing', 'trial_ends_at' => now()->addDays(5)]);
    $sessions = captureCheckoutOptions();

    $this->actingAs($user)
        ->postJson('/api/subscription/checkout', ['plan' => 'business'])
        ->assertOk();

    expect($sessions->options['line_items'][0]['price'])->toBe(Plan::Business->priceId())
        ->and($sessions->options['subscription_data']['trial_period_days'] ?? null)->toBeNull();
});

it('rejects checkout for an unknown plan key', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->postJson('/api/subscription/checkout', ['plan' => 'enterprise'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('plan');
});

it('returns 422 when the Stripe price for a plan is not configured', function () {
    config(['stripe.prices.scale' => null]);
    $user = User::factory()->create();

    $this->actingAs($user)
        ->postJson('/api/subscription/checkout', ['plan' => 'scale'])
        ->assertUnprocessable();
});

it('returns 400 when cancelling without a subscription', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->postJson('/api/subscription/cancel')
        ->assertBadRequest();
});

it('returns 400 when resuming without a subscription', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->postJson('/api/subscription/resume')
        ->assertBadRequest();
});

it('requires auth for subscription endpoints', function () {
    $this->getJson('/api/subscription')->assertUnauthorized();
    $this->postJson('/api/subscription/checkout')->assertUnauthorized();
    $this->postJson('/api/subscription/swap')->assertUnauthorized();
    $this->postJson('/api/subscription/portal')->assertUnauthorized();
    $this->postJson('/api/subscription/cancel')->assertUnauthorized();
    $this->postJson('/api/subscription/resume')->assertUnauthorized();
});
