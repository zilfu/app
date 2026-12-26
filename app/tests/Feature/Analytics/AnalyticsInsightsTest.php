<?php

use App\Models\Account;
use App\Models\MetricSnapshot;
use App\Models\Post;
use App\Models\Space;
use App\Services\Analytics\AnalyticsInsights;
use App\Services\Analytics\AnalyticsManager;
use App\Services\Analytics\AnalyticsRange;
use App\Services\Analytics\Metrics\MetricSet;

function insightsSet(Account $account): MetricSet
{
    return app(AnalyticsManager::class)->metricSet($account);
}

it('builds an audience series from account snapshots', function () {
    $space = Space::factory()->create();
    $account = Account::factory()->threads()->for($space)->create();

    $account->snapshots()->create([
        'date' => now()->subDay()->startOfDay(),
        'metrics' => ['followers' => 100],
    ]);

    $account->snapshots()->create([
        'date' => now()->startOfDay(),
        'metrics' => ['followers' => 110],
    ]);

    $result = app(AnalyticsInsights::class)->audienceSeries($account, insightsSet($account), now()->subDays(7), now());

    expect($result['supported'])->toBeTrue()
        ->and($result['metrics'])->toBe(['followers'])
        ->and($result['points'])->toBe([
            ['date' => now()->subDay()->toDateString(), 'values' => ['followers' => 100]],
            ['date' => now()->toDateString(), 'values' => ['followers' => 110]],
        ]);
});

it('serves a space-local snapshot date for a range expressed in that timezone', function () {
    $this->travelTo(Carbon\Carbon::parse('2026-07-20 20:00:00', 'UTC'));

    $space = Space::factory()->for(\App\Models\Organization::factory()->state(['timezone' => 'Pacific/Auckland']))->create();
    $account = Account::factory()->threads()->for($space)->create();

    /**
     * 20:00 UTC on the 20th is already the 21st in Auckland.
     */
    $account->snapshots()->create([
        'date' => now('Pacific/Auckland')->startOfDay(),
        'metrics' => ['followers' => 120],
    ]);

    [$from, $to] = AnalyticsRange::parse('2026-07-21', '2026-07-21', 'Pacific/Auckland');

    $result = app(AnalyticsInsights::class)->audienceSeries($account, insightsSet($account), $from, $to);

    expect($result['points'])->toBe([
        ['date' => '2026-07-21', 'values' => ['followers' => 120]],
    ]);
});

it('excludes post snapshots and other accounts from the audience series', function () {
    $space = Space::factory()->create();
    $account = Account::factory()->threads()->for($space)->create();
    $otherAccount = Account::factory()->threads()->for($space)->create();

    $post = Post::factory()->for($space->user)->for($account)->published()->create();
    $post->snapshots()->create([
        'date' => now()->startOfDay(),
        'metrics' => ['views' => 500],
    ]);

    $otherAccount->snapshots()->create([
        'date' => now()->startOfDay(),
        'metrics' => ['followers' => 999],
    ]);

    MetricSnapshot::factory()->forAccount()->create([
        'subject_id' => $account->id,
        'date' => now()->startOfDay(),
        'metrics' => ['followers' => 42],
    ]);

    $result = app(AnalyticsInsights::class)->audienceSeries($account, insightsSet($account), now()->subDays(7), now());

    expect($result['points'])->toBe([
        ['date' => now()->toDateString(), 'values' => ['followers' => 42]],
    ]);
});

it('returns every declared account metric, not followers alone', function () {
    $space = Space::factory()->create();
    $account = Account::factory()->pinterest()->for($space)->create();

    $account->snapshots()->create([
        'date' => now()->subDay()->startOfDay(),
        'metrics' => ['followers' => 100, 'following' => 12, 'monthly_views' => 5000, 'pins' => 40, 'boards' => 3],
    ]);

    $result = app(AnalyticsInsights::class)->audienceSeries($account, insightsSet($account), now()->subDays(7), now());

    expect($result['metrics'])->toBe(['followers', 'following', 'monthly_views', 'pins', 'boards'])
        ->and($result['points'][0]['values'])->toBe([
            'followers' => 100,
            'following' => 12,
            'monthly_views' => 5000,
            'pins' => 40,
            'boards' => 3,
        ]);
});

it('ignores snapshot keys the account catalogue never declared', function () {
    $space = Space::factory()->create();
    $account = Account::factory()->threads()->for($space)->create();

    $account->snapshots()->create([
        'date' => now()->startOfDay(),
        'metrics' => ['followers' => 100, 'monthly_views' => 5000],
    ]);

    $result = app(AnalyticsInsights::class)->audienceSeries($account, insightsSet($account), now()->subDays(7), now());

    expect($result['metrics'])->toBe(['followers'])
        ->and($result['points'][0]['values'])->toBe(['followers' => 100]);
});

it('reports no audience history for a platform that declares no account metrics', function () {
    $space = Space::factory()->create();
    $account = Account::factory()->tiktok()->for($space)->create();

    $result = app(AnalyticsInsights::class)->audienceSeries($account, insightsSet($account), now()->subDays(7), now());

    expect($result)->toBe(['supported' => false, 'metrics' => [], 'points' => []]);
});
