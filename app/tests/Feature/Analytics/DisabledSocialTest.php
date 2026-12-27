<?php

use App\Jobs\FetchPostAnalytics;
use App\Models\Account;
use App\Models\Post;
use App\Services\Analytics\AnalyticsManager;
use App\Services\Analytics\Drivers\XAnalyticsDriver;
use App\Services\OAuth\OAuthManager;
use Illuminate\Support\Facades\Queue;

it('does not collect analytics for a social without OAuth keys', function () {
    $manager = app(AnalyticsManager::class);
    $x = Account::factory()->x()->create();

    expect($manager->collects($x))->toBeTrue();

    disableSocial('x');

    expect($manager->collects($x))->toBeFalse()
        ->and($manager->collects(Account::factory()->threads()->create()))->toBeTrue();
});

it('still resolves the driver of a disabled social for backoffice debugging', function () {
    disableSocial('x');

    expect(app(AnalyticsManager::class)->driver('x'))->toBeInstanceOf(XAnalyticsDriver::class);
});

it('does not dispatch analytics jobs for accounts on a disabled social', function () {
    disableSocial('x');

    Queue::fake();

    $disabled = Account::factory()->x()->create();
    $enabled = Account::factory()->threads()->create();

    $this->artisan('analytics:fetch')->assertSuccessful();

    Queue::assertNotPushed(FetchPostAnalytics::class, fn (FetchPostAnalytics $job) => $job->account->is($disabled));
    Queue::assertPushed(FetchPostAnalytics::class, fn (FetchPostAnalytics $job) => $job->account->is($enabled));
});

it('dispatches analytics jobs for x accounts when x has its keys', function () {
    Queue::fake();

    $account = Account::factory()->x()->create();

    $this->artisan('analytics:fetch')->assertSuccessful();

    Queue::assertPushed(FetchPostAnalytics::class, fn (FetchPostAnalytics $job) => $job->account->is($account));
});

it('no-ops an already queued job once its social is disabled', function () {
    disableSocial('x');

    $account = Account::factory()->x()->create();

    Post::factory()->published()->create([
        'account_id' => $account->id,
        'user_id' => $account->space->user_id,
        'metadata' => ['platform_id' => 'tweet-123'],
    ]);

    $manager = Mockery::mock(AnalyticsManager::class);
    $manager->shouldNotReceive('driver');

    (new FetchPostAnalytics($account))->handle($manager, app(OAuthManager::class));

    expect(Post::whereNotNull('analytics')->count())->toBe(0);
});
