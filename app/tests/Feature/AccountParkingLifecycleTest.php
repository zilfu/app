<?php

use App\Enums\Plan;
use App\Models\Account;
use App\Models\Space;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Event;
use Laravel\Cashier\Events\WebhookHandled;
use Laravel\Cashier\Subscription;

beforeEach(function () {
    config([
        'stripe.prices.pro' => 'price_pro_test',
        'stripe.prices.growth' => 'price_growth_test',
        'stripe.prices.business' => 'price_business_test',
        'stripe.prices.scale' => 'price_scale_test',
    ]);
});

/**
 * Connect accounts of distinct ages, because park() keeps the oldest ones.
 *
 * @return Collection<int, Account> oldest first
 */
function parkingRoster(Space $space, int $count): Collection
{
    return collect(range(1, $count))->map(fn (int $n) => Account::factory()->for($space)->create([
        'created_at' => now()->subDays($count - $n),
    ]));
}

/**
 * @param  Collection<int, Account>  $roster
 * @return list<string>
 */
function parkingStates(Collection $roster): array
{
    return $roster->map(function (Account $account): string {
        $account = $account->fresh();

        return match (true) {
            $account->is_active => 'on',
            $account->quota_parked_at !== null => 'parked',
            default => 'off',
        };
    })->values()->all();
}

function parkingSubscribe(User $user, Plan $plan): Subscription
{
    return $user->subscriptions()->create([
        'type' => 'default',
        'stripe_id' => 'sub_parking_test',
        'stripe_status' => 'active',
        'stripe_price' => $plan->priceId(),
        'quantity' => 1,
    ]);
}

/**
 * Leave the subscription as Cashier does when Stripe deletes it.
 */
function parkingLapse(Subscription $subscription): void
{
    $subscription->update([
        'stripe_status' => 'canceled',
        'ends_at' => now()->subSecond(),
    ]);
}

/**
 * The payload Cashier hands its listeners, with only the keys they read.
 */
function parkingWebhook(string $customer, string $type): void
{
    Event::dispatch(new WebhookHandled([
        'type' => $type,
        'data' => ['object' => ['id' => 'sub_parking_test', 'customer' => $customer]],
    ]));
}

it('parks everything the ended plan was paying for, keeping the oldest', function () {
    $user = User::factory()->create(['stripe_id' => 'cus_lapsed']);
    $roster = parkingRoster(Space::factory()->for($user)->create(), 5);

    parkingLapse(parkingSubscribe($user, Plan::Business));

    parkingWebhook('cus_lapsed', 'customer.subscription.deleted');

    expect(parkingStates($roster))->toBe(['on', 'on', 'parked', 'parked', 'parked']);
});

it('hands back only as many accounts as the new plan covers', function () {
    $user = User::factory()->create(['stripe_id' => 'cus_returning']);
    $roster = parkingRoster(Space::factory()->for($user)->create(), 12);
    $subscription = parkingSubscribe($user, Plan::Scale);

    parkingLapse($subscription);
    parkingWebhook('cus_returning', 'customer.subscription.deleted');

    expect(parkingStates($roster))->toBe([...array_fill(0, 2, 'on'), ...array_fill(0, 10, 'parked')]);

    $subscription->update([
        'stripe_status' => 'active',
        'stripe_price' => Plan::Pro->priceId(),
        'ends_at' => null,
    ]);

    parkingWebhook('cus_returning', 'customer.subscription.updated');

    expect(parkingStates($roster))->toBe([...array_fill(0, 10, 'on'), ...array_fill(0, 2, 'parked')]);
});

it('hands the accounts back when a fresh subscription is created', function () {
    $user = User::factory()->create(['stripe_id' => 'cus_new']);
    $roster = parkingRoster(Space::factory()->for($user)->create(), 4);

    parkingLapse(parkingSubscribe($user, Plan::Pro));
    parkingWebhook('cus_new', 'customer.subscription.deleted');

    expect(parkingStates($roster))->toBe(['on', 'on', 'parked', 'parked']);

    $user->subscription('default')->update(['stripe_status' => 'active', 'ends_at' => null]);

    parkingWebhook('cus_new', 'customer.subscription.created');

    expect(parkingStates($roster))->toBe(['on', 'on', 'on', 'on']);
});

it('restores nothing for a subscription Stripe has not made good on', function () {
    $user = User::factory()->create(['stripe_id' => 'cus_pending']);
    $roster = parkingRoster(Space::factory()->for($user)->create(), 5);
    $subscription = parkingSubscribe($user, Plan::Business);

    parkingLapse($subscription);
    parkingWebhook('cus_pending', 'customer.subscription.deleted');

    // With two accounts gone, only the subscription's state can keep the others
    // parked.
    $roster->take(2)->each->delete();
    $parked = $roster->skip(2);

    $subscription->update(['stripe_status' => 'incomplete', 'ends_at' => null]);
    parkingWebhook('cus_pending', 'customer.subscription.created');

    expect(parkingStates($parked))->toBe(['parked', 'parked', 'parked']);

    $subscription->update(['stripe_status' => 'active']);
    parkingWebhook('cus_pending', 'customer.subscription.updated');

    expect(parkingStates($parked))->toBe(['on', 'on', 'on']);
});

it('survives the redeliveries Stripe will make', function () {
    $user = User::factory()->create(['stripe_id' => 'cus_retried']);
    $roster = parkingRoster(Space::factory()->for($user)->create(), 5);
    $subscription = parkingSubscribe($user, Plan::Pro);

    parkingLapse($subscription);
    parkingWebhook('cus_retried', 'customer.subscription.deleted');
    parkingWebhook('cus_retried', 'customer.subscription.deleted');

    expect(parkingStates($roster))->toBe(['on', 'on', 'parked', 'parked', 'parked']);

    $subscription->update(['stripe_status' => 'active', 'ends_at' => null]);
    parkingWebhook('cus_retried', 'customer.subscription.updated');
    parkingWebhook('cus_retried', 'customer.subscription.updated');

    expect(parkingStates($roster))->toBe(['on', 'on', 'on', 'on', 'on']);
});

it('leaves an account its owner switched off switched off', function () {
    $user = User::factory()->create(['stripe_id' => 'cus_mixed']);
    $roster = parkingRoster(Space::factory()->for($user)->create(), 5);
    $subscription = parkingSubscribe($user, Plan::Business);

    parkingLapse($subscription);
    parkingWebhook('cus_mixed', 'customer.subscription.deleted');

    $roster[0]->update(['is_active' => false]);

    $subscription->update(['stripe_status' => 'active', 'ends_at' => null]);

    parkingWebhook('cus_mixed', 'customer.subscription.updated');

    expect(parkingStates($roster))->toBe(['off', 'on', 'on', 'on', 'on']);
});

it('leaves a gifted owner untouched when their subscription ends', function () {
    $user = User::factory()->gifted()->create(['stripe_id' => 'cus_gifted']);
    $roster = parkingRoster(Space::factory()->for($user)->create(), 5);

    parkingLapse(parkingSubscribe($user, Plan::Pro));

    parkingWebhook('cus_gifted', 'customer.subscription.deleted');

    expect(parkingStates($roster))->toBe(['on', 'on', 'on', 'on', 'on']);
});

it('shrugs off a delivery that resolves to no user', function (string $customer) {
    $bystander = User::factory()->create(['stripe_id' => 'cus_bystander']);
    $roster = parkingRoster(Space::factory()->for($bystander)->create(), 3);

    User::factory()->create(['stripe_id' => 'cus_deleted'])->delete();

    parkingWebhook($customer, 'customer.subscription.deleted');
    parkingWebhook($customer, 'customer.subscription.created');
    parkingWebhook($customer, 'customer.subscription.updated');

    expect(parkingStates($roster))->toBe(['on', 'on', 'on']);
})->with([
    'unknown customer' => 'cus_never_seen',
    'deleted user' => 'cus_deleted',
]);

it('lets the owner switch an account off without marking it parked', function () {
    $account = Account::factory()->create();

    $this->actingAs($account->space->user)
        ->patchJson("/spaces/{$account->space_id}/accounts/{$account->id}", ['is_active' => false])
        ->assertOk()
        ->assertJsonPath('data.is_active', false)
        ->assertJsonPath('data.quota_parked_at', null);

    expect($account->fresh()->is_active)->toBeFalse()
        ->and($account->fresh()->quota_parked_at)->toBeNull();
});

it('clears the park stamp when the owner switches a parked account back on', function () {
    $account = Account::factory()->create();
    $account->forceFill(['is_active' => false, 'quota_parked_at' => now()])->save();

    $this->actingAs($account->space->user)
        ->patchJson("/spaces/{$account->space_id}/accounts/{$account->id}", ['is_active' => true])
        ->assertOk()
        ->assertJsonPath('data.is_active', true)
        ->assertJsonPath('data.quota_parked_at', null);

    expect($account->fresh()->is_active)->toBeTrue()
        ->and($account->fresh()->quota_parked_at)->toBeNull();
});

it('refuses to switch on more accounts than the plan covers', function () {
    $user = User::factory()->create();
    $space = Space::factory()->for($user)->create();
    $roster = parkingRoster($space, 3);

    $roster[2]->forceFill(['is_active' => false, 'quota_parked_at' => now()])->save();

    $this->actingAs($user)
        ->patchJson("/spaces/{$space->id}/accounts/{$roster[2]->id}", ['is_active' => true])
        ->assertStatus(422)
        ->assertJsonPath('message', fn (string $message) => str_contains($message, '2 active accounts'));

    expect(parkingStates($roster))->toBe(['on', 'on', 'parked']);
});

it('refuses a toggle from outside the workspace', function () {
    $account = Account::factory()->create();
    $outsider = User::factory()->create();
    $url = "/spaces/{$account->space_id}/accounts/{$account->id}";

    $this->actingAs($outsider)->patchJson($url, ['is_active' => false])->assertForbidden();
    $this->actingAs($outsider)->deleteJson($url)->assertForbidden();

    expect($account->fresh()->is_active)->toBeTrue();
});

it('lets a gifted owner switch on as many accounts as they like', function () {
    $user = User::factory()->gifted()->create();
    $space = Space::factory()->for($user)->create();
    $roster = parkingRoster($space, 5);

    Account::query()->whereIn('id', $roster->pluck('id'))
        ->update(['is_active' => false, 'quota_parked_at' => now()]);

    foreach ($roster as $account) {
        $this->actingAs($user)
            ->patchJson("/spaces/{$space->id}/accounts/{$account->id}", ['is_active' => true])
            ->assertOk();
    }

    expect(parkingStates($roster))->toBe(['on', 'on', 'on', 'on', 'on']);
});
