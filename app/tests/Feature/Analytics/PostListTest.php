<?php

use App\Models\Account;
use App\Models\Post;
use App\Models\Space;
use App\Services\Analytics\ReportCache;
use App\Services\Analytics\Reporting\PostList;
use Illuminate\Support\Facades\DB;

beforeEach(function () {
    $this->space = Space::factory()->for(\App\Models\Organization::factory()->state(['timezone' => 'Europe/Rome']))->create();
});

function postList(Account $account, string $sort = PostList::DEFAULT_SORT, string $direction = 'desc', int $perPage = PostList::DEFAULT_PER_PAGE, int $page = 1): array
{
    return app(PostList::class)->for(
        $account,
        now()->subDays(30)->startOfDay(),
        now()->endOfDay(),
        $account->space->timezone ?? 'UTC',
        $sort,
        $direction,
        $perPage,
        $page,
    );
}

function listedRow(Account $account, array $analytics, ?string $publishedAt = null): Post
{
    return Post::factory()
        ->for($account->space->user)
        ->for($account)
        ->published()
        ->create([
            'published_at' => $publishedAt ?? now()->subDay(),
            'analytics' => $analytics,
        ]);
}

it('says how each row was really scored, not how the platform says it scores', function () {
    $account = Account::factory()->instagram()->for($this->space)->create([
        'analytics_fetched_at' => now(),
    ]);

    $reported = listedRow($account, [
        'total_interactions' => 40,
        'likes' => 30,
        'comments' => 5,
        'saved' => 3,
        'shares' => 2,
        'reach' => 500,
    ], now()->subDay()->toDateTimeString());

    $omitted = listedRow($account, [
        'likes' => 12,
        'comments' => 3,
        'saved' => 1,
        'shares' => 0,
        'reach' => 400,
    ], now()->subDays(2)->toDateTimeString());

    $rows = collect(postList($account)['data'])->keyBy('post_id');

    expect($rows->get($reported->id)['interactions']['source'])->toBe('native')
        ->and($rows->get($reported->id)['interactions']['total'])->toBe(40)
        ->and(array_keys($rows->get($reported->id)['interactions']['components']))
        ->toBe(['total_interactions'])
        ->and($rows->get($omitted->id)['interactions']['source'])->toBe('summed')
        ->and($rows->get($omitted->id)['interactions']['total'])->toBe(16)
        ->and($rows->get($omitted->id)['interactions']['components'])
        ->toBe(['likes' => 12, 'comments' => 3, 'saved' => 1, 'shares' => 0]);
});

it('pages publish time with stable id ordering across tied timestamps', function (string $direction) {
    $account = Account::factory()->threads()->for($this->space)->create([
        'analytics_fetched_at' => now(),
    ]);

    $older = listedRow($account, ['likes' => 1], now()->subDays(5)->toDateTimeString());
    $tied = collect(range(1, 23))->map(fn (): Post => listedRow(
        $account, ['likes' => 2], now()->subDays(3)->startOfDay()->toDateTimeString(),
    ));
    $newer = listedRow($account, ['likes' => 3], now()->subDay()->toDateTimeString());
    $tiedIds = $tied->reverse()->pluck('id')->all();
    $expected = $direction === 'desc'
        ? [$newer->id, ...$tiedIds, $older->id]
        : [$older->id, ...$tiedIds, $newer->id];

    $pages = collect(range(1, 4))->map(
        fn (int $page): array => postList($account, 'published_at', $direction, 10, $page),
    );

    expect($pages->flatMap(fn (array $page): array => array_column($page['data'], 'post_id'))->all())
        ->toBe($expected)
        ->and($pages->map(fn (array $page): int => count($page['data']))->all())->toBe([10, 10, 5, 0]);

    foreach ($pages as $index => $page) {
        expect($page['meta'])->toBe(['current_page' => $index + 1, 'last_page' => 3, 'per_page' => 10, 'total' => 25]);
    }
})->with(['asc', 'desc']);

it('pages publish order without loading the range', function () {
    $account = Account::factory()->threads()->for($this->space)->create([
        'analytics_fetched_at' => now(),
    ]);

    collect(range(1, 25))->each(fn (int $likes) => listedRow(
        $account,
        ['likes' => $likes],
        now()->subDays(10)->addMinutes($likes)->toDateTimeString(),
    ));

    DB::enableQueryLog();

    $page = postList($account, PostList::SORT_PUBLISHED_AT, 'desc', PostList::MIN_PER_PAGE, 2);

    $queries = collect(DB::getQueryLog())->pluck('query');

    DB::disableQueryLog();

    expect($page['meta']['total'])->toBe(25)
        ->and($page['data'])->toHaveCount(10)
        ->and($queries->filter(fn (string $query): bool => str_contains($query, 'select "id", "published_at", "analytics"')))
        ->toBeEmpty()
        ->and($queries->filter(fn (string $query): bool => str_contains($query, 'select count(*)')))
        ->toHaveCount(1);
});

it('caches a derived ordering and rebuilds it once the generation is busted', function () {
    $account = Account::factory()->threads()->for($this->space)->create([
        'analytics_fetched_at' => now(),
    ]);

    $quiet = listedRow($account, ['views' => 10], now()->subDay()->toDateTimeString());
    $loud = listedRow($account, ['views' => 900], now()->subDays(2)->toDateTimeString());

    expect(collect(postList($account, 'views')['data'])->pluck('post_id')->all())
        ->toBe([$loud->id, $quiet->id]);

    Post::query()->whereKey($quiet->id)->update(['analytics' => json_encode(['views' => 5000])]);

    expect(collect(postList($account, 'views')['data'])->pluck('post_id')->all())
        ->toBe([$loud->id, $quiet->id]);

    ReportCache::bust();

    expect(collect(postList($account, 'views')['data'])->pluck('post_id')->all())
        ->toBe([$quiet->id, $loud->id]);
});

it('drops a deleted post from a cached ordering without waiting for a sync', function () {
    $account = Account::factory()->threads()->for($this->space)->create([
        'analytics_fetched_at' => now(),
    ]);

    $posts = collect(range(1, 3))
        ->map(fn (int $views): Post => listedRow(
            $account,
            ['views' => $views * 10],
            now()->subDays(6)->addMinutes($views)->toDateTimeString(),
        ));

    $loudest = $posts->last();

    expect(postList($account, 'views')['meta']['total'])->toBe(3);

    $loudest->delete();

    $page = postList($account, 'views');

    expect(collect($page['data'])->pluck('post_id')->all())
        ->not->toContain($loudest->id)
        ->and($page['data'])->toHaveCount(2)
        ->and($page['meta']['total'])->toBe(2)
        ->and($page['meta']['total'])->toBe(postList($account, 'published_at')['meta']['total']);
});

it('slices one cached ordering into truthful pages', function (string $direction) {
    $account = Account::factory()->threads()->for($this->space)->create([
        'analytics_fetched_at' => now(),
    ]);

    $posts = collect(range(1, 25))
        ->map(fn (int $views): Post => listedRow(
            $account,
            ['views' => $views * 10],
            now()->subDays(6)->addMinutes($views)->toDateTimeString(),
        ));

    $expected = ($direction === 'desc' ? $posts->reverse() : $posts)->pluck('id')->values()->all();

    $pages = collect(range(1, 4))
        ->map(fn (int $page): array => postList($account, 'views', $direction, 10, $page));

    expect($pages->flatMap(fn (array $page): array => collect($page['data'])->pluck('post_id')->all())->all())
        ->toBe($expected)
        ->and($pages->map(fn (array $page): int => count($page['data']))->all())->toBe([10, 10, 5, 0]);

    foreach ($pages as $index => $page) {
        expect($page['meta'])->toBe(['current_page' => $index + 1, 'last_page' => 3, 'per_page' => 10, 'total' => 25]);
    }
})->with(['asc', 'desc']);

it('ranks a summed post against a natively reported one', function () {
    $account = Account::factory()->instagram()->for($this->space)->create([
        'analytics_fetched_at' => now(),
    ]);

    $native = listedRow($account, ['total_interactions' => 20, 'likes' => 20], now()->subDay()->toDateTimeString());
    $summed = listedRow($account, ['likes' => 40, 'comments' => 10], now()->subDays(2)->toDateTimeString());

    $list = postList($account, PostList::SORT_INTERACTIONS);

    expect(collect($list['data'])->pluck('post_id')->all())->toBe([$summed->id, $native->id])
        ->and(collect($list['data'])->pluck('interactions.source')->all())->toBe(['summed', 'native']);
});
