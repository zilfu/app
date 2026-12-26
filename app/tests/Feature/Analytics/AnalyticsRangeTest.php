<?php

use App\Models\Account;
use App\Models\Post;
use App\Models\Space;
use App\Services\Analytics\AnalyticsRange;
use App\Services\Analytics\ReportCache;
use App\Services\Analytics\Reporting\AccountReport;
use App\Services\Analytics\Reporting\PostList;
use Illuminate\Cache\Events\RetrievingKey;
use Illuminate\Cache\Events\RetrievingManyKeys;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;

beforeEach(function () {
    $this->travelTo(Carbon\Carbon::parse('2026-07-20 06:00:00', 'UTC'));

    $this->space = Space::factory()->for(\App\Models\Organization::factory()->state(['timezone' => 'Pacific/Auckland']))->create();
    $this->account = Account::factory()->threads()->for($this->space)->create([
        'analytics_fetched_at' => now(),
    ]);
});

/**
 * @return array{0: Carbon\Carbon, 1: Carbon\Carbon}
 */
function aucklandWeek(): array
{
    return AnalyticsRange::parse('2026-07-06', '2026-07-12', 'Pacific/Auckland');
}

/**
 * Publish a post at an Auckland time, stored in UTC as the publisher does.
 */
function publishAt(string $local, array $analytics, ?Account $account = null): Post
{
    $account ??= test()->account;

    return Post::factory()
        ->for($account->space->user)
        ->for($account)
        ->published()
        ->create([
            'published_at' => Carbon\Carbon::parse($local, 'Pacific/Auckland')->utc(),
            'analytics' => $analytics,
            'metadata' => [],
        ]);
}

function aucklandReport(?Account $account = null): array
{
    [$from, $to] = aucklandWeek();

    return app(AccountReport::class)->for($account ?? test()->account, $from, $to, 'Pacific/Auckland');
}

function aucklandPosts(?Account $account = null): array
{
    [$from, $to] = aucklandWeek();

    return app(PostList::class)->for($account ?? test()->account, $from, $to, 'Pacific/Auckland');
}

it('keeps the first local morning of the range inside every figure', function () {
    $inside = publishAt('2026-07-06 00:30:00', ['views' => 100, 'likes' => 4]);

    $report = aucklandReport();

    $firstDay = collect($report['series']['points'])->firstWhere('date', '2026-07-06');

    expect($report['coverage']['posts_in_range'])->toBe(1)
        ->and(collect($report['totals'])->firstWhere('key', 'views')['value'])->toBe(100)
        ->and($firstDay['posts'])->toBe(1)
        ->and($firstDay['values']['views'])->toBe(100)
        ->and(collect(aucklandPosts()['data'])->pluck('post_id')->all())->toBe([$inside->id]);
});

it('leaves the morning after the local end of the range out of every figure', function () {
    publishAt('2026-07-13 00:30:00', ['views' => 999, 'likes' => 9]);

    $report = aucklandReport();

    expect($report['coverage']['posts_in_range'])->toBe(0)
        ->and(collect($report['totals'])->firstWhere('key', 'views')['value'])->toBe(0)
        ->and(aucklandPosts()['data'])->toBe([])
        ->and(aucklandPosts()['meta']['total'])->toBe(0)
        ->and(collect($report['series']['points'])->pluck('date')->last())->toBe('2026-07-12');
});

it('sums the daily bars to the total printed above them', function () {
    publishAt('2026-07-06 00:30:00', ['views' => 100]);
    publishAt('2026-07-09 20:00:00', ['views' => 30]);
    publishAt('2026-07-12 23:30:00', ['views' => 7]);
    publishAt('2026-07-13 00:30:00', ['views' => 999]);

    $report = aucklandReport();

    $charted = collect($report['series']['points'])
        ->sum(fn (array $point): int => $point['values']['views'] ?? 0);

    expect($charted)->toBe(137)
        ->and(collect($report['totals'])->firstWhere('key', 'views')['value'])->toBe(137);
});

it('anchors an offset-carrying date in the timezone the payload claims', function () {
    publishAt('2026-07-06 00:30:00', ['views' => 100]);
    publishAt('2026-07-13 06:00:00', ['views' => 999]);

    [$from, $to] = AnalyticsRange::parse(
        '2026-07-06T00:00:00Z',
        '2026-07-12T00:00:00Z',
        'Pacific/Auckland',
    );

    $report = app(AccountReport::class)->for($this->account, $from, $to, 'Pacific/Auckland');

    $dates = collect($report['series']['points'])->pluck('date');

    expect($report['range']['days'])->toBe(7)
        ->and($dates->all())->toHaveCount(7)
        ->and($dates->first())->toBe('2026-07-06')
        ->and($dates->last())->toBe('2026-07-12')
        ->and($report['coverage']['posts_in_range'])->toBe(1)
        ->and(collect($report['totals'])->firstWhere('key', 'views')['value'])->toBe(100);
});

it('clamps a future end of range to the end of the space own today', function () {
    [$from, $to] = AnalyticsRange::parse('2026-07-14', '2026-08-31', 'Pacific/Auckland');

    expect($from->toDateTimeString())->toBe('2026-07-14 00:00:00')
        ->and($to->toDateTimeString())->toBe('2026-07-20 23:59:59')
        ->and($to->timezoneName)->toBe('Pacific/Auckland');
});

it('keeps today inside the window the clamp produces', function () {
    publishAt('2026-07-20 17:00:00', ['views' => 42]);

    [$from, $to] = AnalyticsRange::parse('2026-07-20', '2026-12-31', 'Pacific/Auckland');

    $report = app(AccountReport::class)->for($this->account, $from, $to, 'Pacific/Auckland');

    expect($report['range']['days'])->toBe(1)
        ->and($report['range']['to'])->toBe('2026-07-20')
        ->and($report['coverage']['posts_in_range'])->toBe(1)
        ->and(collect($report['totals'])->firstWhere('key', 'views')['value'])->toBe(42);
});

it('falls back to the default week when the whole range is in the future', function () {
    [$from, $to] = AnalyticsRange::parse('2026-08-01', '2026-08-31', 'Pacific/Auckland');

    expect($from->toDateString())->toBe('2026-07-14')
        ->and($to->toDateString())->toBe('2026-07-20')
        ->and($to->toTimeString())->toBe('23:59:59');
});

it('leaves a range that is entirely in the past alone', function () {
    [$from, $to] = AnalyticsRange::parse('2026-05-01', '2026-05-31', 'Pacific/Auckland');

    expect($from->toDateTimeString())->toBe('2026-05-01 00:00:00')
        ->and($to->toDateTimeString())->toBe('2026-05-31 23:59:59');
});

it('spends the whole span allowance on days that exist', function () {
    [$from, $to] = AnalyticsRange::parse('2025-01-01', '2026-12-31', 'Pacific/Auckland');

    expect($to->toDateString())->toBe('2026-07-20')
        ->and($from->toDateString())->toBe('2025-07-20')
        ->and((int) $from->diffInDays($to))->toBe(365);
});

it('reads a same-day request that carries a time as that day', function () {
    [$from, $to] = AnalyticsRange::parse(
        '2026-07-20T00:00:00Z',
        '2026-07-20T00:00:00Z',
        'Pacific/Auckland',
    );

    expect($from->toDateTimeString())->toBe('2026-07-20 00:00:00')
        ->and($to->toDateTimeString())->toBe('2026-07-20 23:59:59');
});

it('selects one window for the two ways the same range can be written', function () {
    [$plainFrom, $plainTo] = aucklandWeek();

    [$isoFrom, $isoTo] = AnalyticsRange::parse(
        '2026-07-06T00:00:00Z',
        '2026-07-12T00:00:00Z',
        'Pacific/Auckland',
    );

    expect($isoFrom->eq($plainFrom))->toBeTrue()
        ->and($isoTo->eq($plainTo))->toBeTrue()
        ->and($isoFrom->timezoneName)->toBe('Pacific/Auckland');
});

/**
 * Chile moves its clocks at midnight, so 2026-09-06 has no 00:00 there.
 *
 * The test travels past that day, because a range stops at today.
 */
it('plots every day of a range whose local midnight does not exist', function () {
    $this->travelTo(Carbon\Carbon::parse('2026-09-30 12:00:00', 'UTC'));

    $santiago = Space::factory()->for(\App\Models\Organization::factory()->state(['timezone' => 'America/Santiago']))->create();
    $account = Account::factory()->threads()->for($santiago)->create([
        'analytics_fetched_at' => now(),
    ]);

    foreach (['2026-09-04 10:00:00' => 5, '2026-09-08 10:00:00' => 11] as $local => $views) {
        Post::factory()
            ->for($santiago->user)
            ->for($account)
            ->published()
            ->create([
                'published_at' => Carbon\Carbon::parse($local, 'America/Santiago')->utc(),
                'analytics' => ['views' => $views],
                'metadata' => [],
            ]);
    }

    [$from, $to] = AnalyticsRange::parse('2026-09-04', '2026-09-08', 'America/Santiago');

    $report = app(AccountReport::class)->for($account, $from, $to, 'America/Santiago');

    $charted = collect($report['series']['points'])
        ->sum(fn (array $point): int => $point['values']['views'] ?? 0);

    expect(collect($report['series']['points'])->pluck('date')->all())
        ->toBe(['2026-09-04', '2026-09-05', '2026-09-06', '2026-09-07', '2026-09-08'])
        ->and($charted)->toBe(16)
        ->and(collect($report['totals'])->firstWhere('key', 'views')['value'])->toBe(16)
        ->and($report['coverage']['days_in_range'])->toBe(5);
});

it('exports the same posts the page counted', function () {
    publishAt('2026-07-06 00:30:00', ['views' => 100]);
    publishAt('2026-07-13 00:30:00', ['views' => 999]);

    [$from, $to] = aucklandWeek();

    $exported = Post::query()
        ->where('account_id', $this->account->id)
        ->analyticsEligible()
        ->publishedBetween($from, $to)
        ->pluck('analytics');

    expect($exported)->toHaveCount(1)
        ->and($exported->first()['views'])->toBe(100);
});

it('reads the audience history by the user own day, not by an instant', function () {
    $pinterest = Account::factory()->pinterest()->for($this->space)->create([
        'analytics_fetched_at' => now(),
    ]);

    foreach (['2026-07-06' => 100, '2026-07-12' => 160] as $date => $followers) {
        App\Models\MetricSnapshot::factory()->create([
            'subject_type' => (new Account)->getMorphClass(),
            'subject_id' => $pinterest->id,
            'date' => $date,
            'metrics' => ['followers' => $followers],
        ]);
    }

    $audience = aucklandReport($pinterest)['audience'];

    expect(collect($audience['points'])->pluck('date')->all())->toBe(['2026-07-06', '2026-07-12'])
        ->and($audience['change']['followers'])->toBe(60);
});

it('caches a report per timezone so a zone change is not served the old buckets', function () {
    publishAt('2026-07-06 00:30:00', ['views' => 100]);

    [$from, $to] = aucklandWeek();
    $report = app(AccountReport::class);

    $auckland = $report->cached($this->account, $from, $to, 'Pacific/Auckland');
    $utc = $report->cached($this->account, $from, $to, 'UTC');

    expect($auckland['range']['timezone'])->toBe('Pacific/Auckland')
        ->and($utc['range']['timezone'])->toBe('UTC')
        ->and($auckland['series']['timezone'])->toBe('Pacific/Auckland')
        ->and($utc['series']['timezone'])->toBe('UTC');
});

it('answers the index without building a report it throws away', function () {
    publishAt('2026-07-06 00:30:00', ['views' => 100, 'likes' => 4]);

    [$from, $to] = aucklandWeek();

    DB::flushQueryLog();
    DB::enableQueryLog();

    $summary = app(AccountReport::class)->summaries([$this->account], $from, $to, 'Pacific/Auckland')[0];

    $summaryQueries = count(DB::getQueryLog());

    expect(array_keys($summary))->toBe([
        'account', 'collection', 'headline_metric', 'totals', 'interactions', 'rates', 'coverage',
    ])
        ->and(collect($summary['totals'])->firstWhere('key', 'views')['value'])->toBe(100)
        ->and($summary['coverage']['posts_in_range'])->toBe(1);

    Cache::flush();
    DB::flushQueryLog();

    app(AccountReport::class)->for($this->account, $from, $to, 'Pacific/Auckland');

    expect($summaryQueries)->toBeLessThan(count(DB::getQueryLog()));

    DB::disableQueryLog();
});

it('serves the index from a report that is already cached', function () {
    publishAt('2026-07-06 00:30:00', ['views' => 100]);

    [$from, $to] = aucklandWeek();
    $report = app(AccountReport::class);

    $full = $report->cached($this->account, $from, $to, 'Pacific/Auckland');
    $summary = $report->summaries([$this->account], $from, $to, 'Pacific/Auckland')[0];

    expect($summary['totals'])->toBe($full['totals'])
        ->and($summary['coverage'])->toBe($full['coverage']);
});

it('reads every account\'s cached index rows in one cache round trip', function () {
    $other = Account::factory()->for($this->space)->create(['social' => 'instagram']);

    [$from, $to] = aucklandWeek();
    $report = app(AccountReport::class);

    $cold = $report->summaries([$this->account, $other], $from, $to, 'Pacific/Auckland');

    $reads = [];
    Event::listen(RetrievingKey::class, function (RetrievingKey $event) use (&$reads) {
        $reads[] = $event->key;
    });
    Event::listen(RetrievingManyKeys::class, function (RetrievingManyKeys $event) use (&$reads) {
        $reads[] = $event->keys;
    });

    $warm = $report->summaries([$this->account, $other], $from, $to, 'Pacific/Auckland');

    expect($warm)->toBe($cold)
        ->and(array_column(array_column($warm, 'account'), 'id'))->toBe([$this->account->id, $other->id])
        ->and($reads)->toHaveCount(2)
        ->and($reads[0])->toBe(ReportCache::KEY)
        ->and($reads[1])->toHaveCount(4);
});

it('summarises an account whose social has no analytics driver', function () {
    $account = Account::factory()->for($this->space)->create(['social' => 'myspace']);

    [$from, $to] = aucklandWeek();

    $summary = app(AccountReport::class)->summaries([$account], $from, $to, 'Pacific/Auckland')[0];

    expect($summary['collection']['state'])->toBe('unsupported')
        ->and($summary['totals'])->toBe([])
        ->and($summary['interactions'])->toBeNull()
        ->and($summary['coverage'])->toBeNull();
});

it('does not serve a report cached under a superseded contract', function () {
    publishAt('2026-07-06 00:30:00', ['views' => 100, 'likes' => 4]);

    [$from, $to] = aucklandWeek();

    /**
     * The key that a build without a contract version used.
     */
    $staleKey = sprintf(
        'analytics:report:%s:%d:%s_%s:%s',
        ReportCache::generation(),
        $this->account->id,
        $from->toDateString(),
        $to->toDateString(),
        'Pacific/Auckland',
    );

    Cache::forever($staleKey, ['contract' => 'analytics.v0', 'totals' => []]);

    $report = app(AccountReport::class)->cached($this->account, $from, $to, 'Pacific/Auckland');

    expect($report['contract'])->toBe(AccountReport::CONTRACT)
        ->and(collect($report['totals'])->firstWhere('key', 'views')['value'])->toBe(100);
});
