<?php

use App\Models\Account;
use App\Models\MetricSnapshot;
use App\Models\Post;
use App\Models\Space;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

beforeEach(function () {
    $this->freezeTime();

    $this->space = Space::factory()->create();
});

function backfillMigration(): Migration
{
    return require database_path('migrations/2026_07_25_152400_backfill_analytics_fetched_at_on_accounts.php');
}

function unstampedAccount(): Account
{
    return Account::factory()->threads()->for(test()->space)->create(['analytics_fetched_at' => null]);
}

function collectedPost(Account $account, array $attributes = []): Post
{
    return Post::factory()
        ->published()
        ->for($account->space->user)
        ->for($account)
        ->create([
            'published_at' => now()->subDay(),
            'analytics' => ['views' => 5],
            'metadata' => ['platform_id' => 'platform-1'],
            ...$attributes,
        ]);
}

it('stamps the accounts from a migration that runs after the schema change', function () {
    $account = unstampedAccount();
    $post = collectedPost($account);

    MetricSnapshot::factory()->create([
        'subject_type' => $post->getMorphClass(),
        'subject_id' => $post->id,
        'date' => now()->subDays(3)->toDateString(),
    ]);

    backfillMigration()->up();

    expect($account->fresh()->analytics_fetched_at?->toDateString())
        ->toBe(now()->subDays(3)->toDateString());
});

it('adds the column without stamping a single row behind the lock', function () {
    $account = unstampedAccount();

    collectedPost($account, ['updated_at' => now()->subDays(5)]);

    Schema::table('accounts', function (Blueprint $table): void {
        $table->dropColumn(['analytics_metric_health', 'analytics_fetched_at']);
    });

    (require database_path('migrations/2026_07_25_152334_add_analytics_health_to_accounts_table.php'))->up();

    expect(Schema::hasColumn('accounts', 'analytics_fetched_at'))->toBeTrue()
        ->and($account->fresh()->analytics_fetched_at)->toBeNull();
});

it('reads a whole chunk of accounts in a handful of statements', function () {
    $snapshotDate = now()->subDays(2)->toDateString();
    $writtenAt = now()->subDays(6);

    $stamped = collect(range(1, 20))->map(function () use ($snapshotDate): Account {
        $account = unstampedAccount();

        MetricSnapshot::factory()->create([
            'subject_type' => $account->getMorphClass(),
            'subject_id' => $account->id,
            'date' => $snapshotDate,
            'metrics' => ['followers' => 10],
        ]);

        return $account;
    });

    $fallback = collect(range(1, 5))->map(function () use ($writtenAt): Account {
        $account = unstampedAccount();

        collectedPost($account, ['updated_at' => $writtenAt]);

        return $account;
    });

    $untouched = unstampedAccount();

    DB::flushQueryLog();
    DB::enableQueryLog();

    backfillMigration()->up();

    $queries = count(DB::getQueryLog());

    DB::disableQueryLog();

    expect($queries)->toBeLessThan(15)
        ->and($stamped->every(fn (Account $account): bool => $account->fresh()->analytics_fetched_at?->toDateString() === $snapshotDate))->toBeTrue()
        ->and($fallback->every(fn (Account $account): bool => $account->fresh()->analytics_fetched_at?->toDateTimeString() === $writtenAt->toDateTimeString()))->toBeTrue()
        ->and($untouched->fresh()->analytics_fetched_at)->toBeNull();
});

it('neither touches updated_at nor moves a stamp it has already written', function () {
    $account = unstampedAccount();
    $post = collectedPost($account);

    MetricSnapshot::factory()->create([
        'subject_type' => $post->getMorphClass(),
        'subject_id' => $post->id,
        'date' => now()->subDays(4)->toDateString(),
    ]);

    $touchedAt = $account->updated_at;

    backfillMigration()->up();

    $stamped = $account->fresh();

    MetricSnapshot::factory()->create([
        'subject_type' => $post->getMorphClass(),
        'subject_id' => $post->id,
        'date' => now()->toDateString(),
    ]);

    backfillMigration()->up();

    expect($stamped->updated_at->toDateTimeString())->toBe($touchedAt->toDateTimeString())
        ->and($account->fresh()->analytics_fetched_at->eq($stamped->analytics_fetched_at))->toBeTrue();
});

function accountStampSchemaMigration(): Migration
{
    return require database_path('migrations/2026_07_26_091500_add_analytics_account_fetched_at_to_accounts_table.php');
}

function accountStampBackfillMigration(): Migration
{
    return require database_path('migrations/2026_07_26_091501_backfill_analytics_account_fetched_at_on_accounts.php');
}

function unstampedAccountScope(array $attributes = []): Account
{
    return Account::factory()->threads()->for(test()->space)->create([
        'analytics_fetched_at' => now(),
        'analytics_account_fetched_at' => null,
        ...$attributes,
    ]);
}

function accountSnapshot(Account $account, string $date): MetricSnapshot
{
    return MetricSnapshot::factory()->create([
        'subject_type' => $account->getMorphClass(),
        'subject_id' => $account->id,
        'date' => $date,
        'metrics' => ['followers' => 10],
    ]);
}

it('stamps the account scope from a migration that runs after the schema change', function () {
    $account = unstampedAccountScope();

    accountSnapshot($account, now()->subDays(3)->toDateString());

    accountStampBackfillMigration()->up();

    expect($account->fresh()->analytics_account_fetched_at?->toDateString())
        ->toBe(now()->subDays(3)->toDateString());
});

it('adds the account-scope column without stamping a single row behind the lock', function () {
    $account = unstampedAccountScope();

    accountSnapshot($account, now()->subDays(3)->toDateString());

    Schema::table('accounts', function (Blueprint $table): void {
        $table->dropColumn('analytics_account_fetched_at');
    });

    accountStampSchemaMigration()->up();

    expect(Schema::hasColumn('accounts', 'analytics_account_fetched_at'))->toBeTrue()
        ->and($account->fresh()->analytics_account_fetched_at)->toBeNull();
});

it('writes a whole chunk of account stamps in a handful of statements', function () {
    $collectedOn = now()->subDays(2)->toDateString();

    $stamped = collect(range(1, 20))->map(function () use ($collectedOn): Account {
        $account = unstampedAccountScope();

        accountSnapshot($account, now()->subDays(9)->toDateString());
        accountSnapshot($account, $collectedOn);

        return $account;
    });

    $unsnapshotted = unstampedAccountScope();

    $keptAt = now()->subDays(30);
    $kept = unstampedAccountScope(['analytics_account_fetched_at' => $keptAt]);

    accountSnapshot($kept, now()->toDateString());

    DB::flushQueryLog();
    DB::enableQueryLog();

    accountStampBackfillMigration()->up();

    $queries = count(DB::getQueryLog());

    DB::disableQueryLog();

    expect($queries)->toBeLessThan(10)
        ->and($stamped->every(fn (Account $account): bool => $account->fresh()->analytics_account_fetched_at?->toDateTimeString() === Carbon::parse($collectedOn)->startOfDay()->toDateTimeString()))->toBeTrue()
        ->and($unsnapshotted->fresh()->analytics_account_fetched_at)->toBeNull()
        ->and($kept->fresh()->analytics_account_fetched_at->toDateTimeString())->toBe($keptAt->toDateTimeString());
});

it('neither touches updated_at nor moves an account stamp it has already written', function () {
    $account = unstampedAccountScope(['updated_at' => now()->subDays(10)]);

    accountSnapshot($account, now()->subDays(4)->toDateString());

    $touchedAt = $account->updated_at;

    accountStampBackfillMigration()->up();

    $stamped = $account->fresh();

    accountSnapshot($account, now()->toDateString());

    accountStampBackfillMigration()->up();

    expect($stamped->updated_at->toDateTimeString())->toBe($touchedAt->toDateTimeString())
        ->and($stamped->analytics_account_fetched_at->toDateString())->toBe(now()->subDays(4)->toDateString())
        ->and($account->fresh()->analytics_account_fetched_at->eq($stamped->analytics_account_fetched_at))->toBeTrue();
});
