<?php

use App\Enums\Plan;
use App\Models\Account;
use App\Models\Space;
use App\Models\User;
use App\Services\AccountParker;
use Illuminate\Support\Collection;

beforeEach(function () {
    config([
        'stripe.prices.pro' => 'price_pro_test',
        'stripe.prices.growth' => 'price_growth_test',
        'stripe.prices.business' => 'price_business_test',
        'stripe.prices.scale' => 'price_scale_test',
    ]);
});

/**
 * Connect accounts to one owner and get them back oldest first.
 *
 * They are inserted newest first and split across two spaces, so a test can't
 * pass on the order of the ids or on a single space.
 *
 * @return Collection<int, Account>
 */
function parkerAccounts(User $owner, int $count): Collection
{
    $spaces = Space::factory()->count(2)->for($owner)->create();

    return collect(range(1, $count))
        ->map(fn (int $n) => Account::factory()
            ->for($spaces[$n % 2])
            ->create(['created_at' => now()->subDays($n)]))
        ->reverse()
        ->values();
}

/**
 * Put the owner on a plan, and drop the subscription that Cashier has cached.
 */
function parkerSubscription(User $owner, Plan $plan): void
{
    $owner->subscriptions()->create([
        'type' => 'default',
        'stripe_id' => 'sub_test_'.uniqid(),
        'stripe_status' => 'active',
        'stripe_price' => $plan->priceId(),
        'quantity' => 1,
    ]);

    $owner->refresh();
}

/**
 * Get the ids of the owner's active accounts, oldest first.
 *
 * @return array<int, int>
 */
function parkerActiveIds(User $owner): array
{
    return $owner->accounts()
        ->where('accounts.is_active', true)
        ->orderBy('accounts.created_at')
        ->orderBy('accounts.id')
        ->pluck('accounts.id')
        ->all();
}

it('keeps the oldest accounts the plan covers and parks the rest', function () {
    $owner = User::factory()->create();
    $accounts = parkerAccounts($owner, 5);

    expect(app(AccountParker::class)->park($owner))->toBe(3);

    expect(parkerActiveIds($owner))->toBe($accounts->take(2)->pluck('id')->all());
});

it('stamps the accounts it parks and leaves the ones it keeps unmarked', function () {
    $owner = User::factory()->create();
    $accounts = parkerAccounts($owner, 5);

    app(AccountParker::class)->park($owner);

    foreach ($accounts->take(2) as $account) {
        $kept = $account->fresh();

        expect($kept->is_active)->toBeTrue()
            ->and($kept->quota_parked_at)->toBeNull();
    }

    foreach ($accounts->skip(2) as $account) {
        $parked = $account->fresh();

        expect($parked->is_active)->toBeFalse()
            ->and($parked->quota_parked_at)->not->toBeNull();
    }
});

it('parks nothing on a second run', function () {
    $owner = User::factory()->create();
    parkerAccounts($owner, 5);
    $parker = app(AccountParker::class);

    expect($parker->park($owner))->toBe(3);

    $stamps = Account::query()
        ->whereNotNull('quota_parked_at')
        ->pluck('quota_parked_at', 'id')
        ->map(fn ($at) => $at->toIso8601String());

    $this->travel(1)->days();

    expect($parker->park($owner))->toBe(0)
        ->and(Account::query()->whereNotNull('quota_parked_at')->count())->toBe(3)
        ->and(Account::query()
            ->whereNotNull('quota_parked_at')
            ->pluck('quota_parked_at', 'id')
            ->map(fn ($at) => $at->toIso8601String())
            ->all())->toEqual($stamps->all());
});

it('leaves a gifted owner alone, having no cap to enforce', function () {
    $owner = User::factory()->gifted()->create();
    parkerAccounts($owner, 6);

    expect(app(AccountParker::class)->park($owner))->toBe(0)
        ->and($owner->accounts()->where('accounts.is_active', false)->count())->toBe(0);
});

it('parks nothing while the owner is inside the cap', function () {
    $owner = User::factory()->create();
    parkerSubscription($owner, Plan::Pro);
    parkerAccounts($owner, 10);

    expect(app(AccountParker::class)->park($owner))->toBe(0)
        ->and($owner->accounts()->where('accounts.is_active', false)->count())->toBe(0);
});

it('hands back what the lapse took when a plan covers it again', function () {
    $owner = User::factory()->create();
    $accounts = parkerAccounts($owner, 5);
    $parker = app(AccountParker::class);

    $parker->park($owner);
    parkerSubscription($owner, Plan::Pro);

    expect($parker->unpark($owner))->toBe(3);

    foreach ($accounts as $account) {
        $restored = $account->fresh();

        expect($restored->is_active)->toBeTrue()
            ->and($restored->quota_parked_at)->toBeNull();
    }
});

it('never restores an account the owner switched off themselves', function () {
    $owner = User::factory()->create();
    $accounts = parkerAccounts($owner, 6);
    $parker = app(AccountParker::class);

    $byHand = $accounts->first();
    $byHand->update(['is_active' => false]);

    // Free keeps 2 of the 5 active accounts.
    expect($parker->park($owner))->toBe(3);

    parkerSubscription($owner, Plan::Scale);

    expect($parker->unpark($owner))->toBe(3)
        ->and(parkerActiveIds($owner))->toBe($accounts->skip(1)->pluck('id')->all());

    $untouched = $byHand->fresh();

    expect($untouched->is_active)->toBeFalse()
        ->and($untouched->quota_parked_at)->toBeNull();
});

it('restores only as far as the new plan reaches', function () {
    $owner = User::factory()->create();
    $accounts = parkerAccounts($owner, 42);
    $parker = app(AccountParker::class);

    expect($parker->park($owner))->toBe(40);

    parkerSubscription($owner, Plan::Pro);

    expect($parker->unpark($owner))->toBe(8)
        ->and(parkerActiveIds($owner))->toBe($accounts->take(10)->pluck('id')->all())
        ->and($owner->accounts()->whereNotNull('accounts.quota_parked_at')->count())->toBe(32);
});

it('touches only the accounts of the owner it was given', function () {
    $owner = User::factory()->create();
    $other = User::factory()->create();
    parkerAccounts($owner, 4);
    $theirs = parkerAccounts($other, 4);
    $parker = app(AccountParker::class);

    expect($parker->park($owner))->toBe(2)
        ->and(parkerActiveIds($other))->toBe($theirs->pluck('id')->all());

    // $other lapsed too, and must not be restored along with $owner.
    $parker->park($other);
    parkerSubscription($owner, Plan::Pro);

    expect($parker->unpark($owner))->toBe(2)
        ->and(parkerActiveIds($other))->toBe($theirs->take(2)->pluck('id')->all());
});
