<?php

use App\Models\Account;
use App\Models\Space;
use App\Models\User;
use App\Services\AccountParker;
use App\Services\AccountQuota;

it('counts only the accounts of the given owner', function () {
    $quota = app(AccountQuota::class);

    $owner = User::factory()->create();
    $other = User::factory()->create();

    Account::factory()->count(2)->for(Space::factory()->for($owner))->create();
    Account::factory()->for(Space::factory()->for($owner))->create(['disconnected_at' => now()]);
    Account::factory()->for(Space::factory()->for($other))->create();

    // A disconnected account still holds its slot.
    expect($quota->accountsUsed($owner))->toBe(3)
        ->and($quota->accountsUsed($other))->toBe(1);
});

it('frees the slots of a soft-deleted space', function () {
    $quota = app(AccountQuota::class);

    $owner = User::factory()->create();
    Account::factory()->for(Space::factory()->for($owner))->create();

    $space = Space::factory()->for($owner)->create();
    Account::factory()->count(2)->for($space)->create();

    $space->delete();

    expect($quota->accountsUsed($owner))->toBe(1);
});

it('still counts parked accounts against the cap', function () {
    $quota = app(AccountQuota::class);

    $owner = User::factory()->create();
    Account::factory()->count(5)->for(Space::factory()->for($owner))->create();

    expect(app(AccountParker::class)->park($owner))->toBe(3);

    expect($quota->accountsUsed($owner))->toBe(5)
        ->and($quota->remainingConnectableAccounts($owner))->toBe(0)
        ->and($quota->canConnectAccount($owner))->toBeFalse()
        ->and($quota->requiresUpgradeToConnect($owner))->toBeTrue();
});
