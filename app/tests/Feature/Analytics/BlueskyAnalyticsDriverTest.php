<?php

use App\Jobs\FetchPostAnalytics;
use App\Models\Account;
use App\Models\Post;
use App\Models\SharedReport;
use App\Services\Analytics\Drivers\BlueskyAnalyticsDriver;
use App\Services\Analytics\Reporting\AccountReport;
use App\Services\Analytics\Reporting\DashboardResults;
use Illuminate\Http\Client\Request;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Http;

beforeEach(function () {
    $this->account = Account::factory()->bluesky()->create();
    $this->driver = app(BlueskyAnalyticsDriver::class);
});

/**
 * @return Collection<int, Post>
 */
function blueskyPublishedPosts(Account $account, int $count): Collection
{
    return Post::factory()
        ->count($count)
        ->published()
        ->sequence(fn ($sequence) => ['metadata' => [
            'platform_id' => "at://{$account->sid}/app.bsky.feed.post/post{$sequence->index}",
        ]])
        ->create([
            'account_id' => $account->id,
            'user_id' => $account->space->user_id,
        ]);
}

/**
 * Get the post addresses that a request asked for, in order.
 *
 * @return list<string>
 */
function blueskyRequestedUris(Request $request): array
{
    preg_match_all('/[?&]uris=([^&]*)/', $request->url(), $matches);

    return array_map(rawurldecode(...), $matches[1]);
}

/**
 * Answer every requested post with the same counts, like Bluesky does.
 */
function fakeBlueskyCounts(array $counts, array $profile = []): void
{
    Http::fake([
        'public.api.bsky.app/xrpc/app.bsky.feed.getPosts*' => fn (Request $request) => Http::response([
            'posts' => array_map(fn (string $uri): array => ['uri' => $uri, ...$counts], blueskyRequestedUris($request)),
        ]),
        'public.api.bsky.app/xrpc/app.bsky.actor.getProfile*' => Http::response($profile),
    ]);
}

it('fetches the public counts of a post without a token', function () {
    $post = blueskyPublishedPosts($this->account, 1)->first();

    fakeBlueskyCounts([
        'likeCount' => 10,
        'replyCount' => 2,
        'repostCount' => 5,
        'quoteCount' => 0,
        'bookmarkCount' => 4,
        'indexedAt' => '2026-12-01T10:00:00.000Z',
    ]);

    expect($this->driver->fetch($this->account, collect([$post])))->toBe([
        $post->id => ['likes' => 10, 'replies' => 2, 'reposts' => 5, 'quotes' => 0, 'bookmarks' => 4],
    ]);

    Http::assertSent(fn (Request $request): bool => ! $request->hasHeader('Authorization')
        && blueskyRequestedUris($request) === [$post->metadata['platform_id']]);
});

it('asks for no more than 25 posts at a time', function () {
    $posts = blueskyPublishedPosts($this->account, 30);

    fakeBlueskyCounts(['likeCount' => 1]);

    expect($this->driver->fetch($this->account, $posts))->toHaveCount(30);

    expect(Http::recorded()->map(fn (array $pair): int => count(blueskyRequestedUris($pair[0])))->all())
        ->toBe([25, 5]);
});

it('skips posts without an address and posts that Bluesky leaves out', function () {
    [$shown, $deleted, $unknown] = blueskyPublishedPosts($this->account, 3)->all();
    $unknown->update(['metadata' => []]);

    Http::fake(['*' => Http::response(['posts' => [
        ['uri' => $shown->metadata['platform_id'], 'likeCount' => 3],
    ]])]);

    expect($this->driver->fetch($this->account, collect([$shown, $deleted, $unknown])))
        ->toBe([$shown->id => ['likes' => 3]]);
});

it('sends nothing when no post has an address', function () {
    Http::fake();

    expect($this->driver->fetch($this->account, collect()))->toBe([]);

    Http::assertNothingSent();
});

it('keeps the posts of the other requests when one fails', function (int $status, bool $reported) {
    Exceptions::fake();
    $posts = blueskyPublishedPosts($this->account, 26);

    Http::fakeSequence()
        ->push(['error' => 'Failed'], $status)
        ->push(['posts' => [['uri' => $posts->last()->metadata['platform_id'], 'likeCount' => 7]]]);

    expect($this->driver->fetch($this->account, $posts))->toBe([$posts->last()->id => ['likes' => 7]]);

    $reported
        ? Exceptions::assertReported(RequestException::class)
        : Exceptions::assertNothingReported();
})->with([
    'rate limit' => [429, false],
    'outage' => [502, false],
    'refusal' => [400, true],
]);

it('fetches the public counts of the account', function () {
    fakeBlueskyCounts([], [
        'did' => $this->account->sid,
        'handle' => $this->account->handler,
        'followersCount' => 1200,
        'followsCount' => 80,
        'postsCount' => 340,
    ]);

    expect($this->driver->fetchAccountMetrics($this->account))
        ->toBe(['followers' => 1200, 'following' => 80, 'posts' => 340]);

    Http::assertSent(fn (Request $request): bool => $request['actor'] === $this->account->sid);
});

it('returns no account counts when Bluesky has none to give', function (int $status) {
    Exceptions::fake();
    Http::fake(['*' => Http::response(['error' => 'Failed'], $status)]);

    expect($this->driver->fetchAccountMetrics($this->account))->toBe([]);

    Exceptions::assertNothingReported();
})->with(['account not shown' => 400, 'rate limit' => 429, 'outage' => 502]);

it('reports an account without views from collection to the client report', function () {
    blueskyPublishedPosts($this->account, 2);

    fakeBlueskyCounts(
        ['likeCount' => 10, 'replyCount' => 2, 'repostCount' => 5, 'quoteCount' => 1, 'bookmarkCount' => 4],
        ['handle' => $this->account->handler, 'followersCount' => 1200, 'followsCount' => 80, 'postsCount' => 340],
    );

    FetchPostAnalytics::dispatchSync($this->account);

    $account = $this->account->refresh();
    $report = app(AccountReport::class)->for($account, now()->subDays(29)->startOfDay(), now()->endOfDay(), 'UTC');

    expect($report['collection']['state'])->toBe('ok')
        ->and($report['headline_metric'])->toBeNull()
        ->and($report['rates'])->toBe([])
        ->and(array_column($report['totals'], 'value', 'key'))->toBe(['likes' => 20, 'replies' => 4, 'reposts' => 10])
        ->and($report['interactions']['value'])->toBe(44)
        ->and($report['audience']['latest']['values']['followers'])->toBe(1200);

    $dashboard = app(DashboardResults::class)->for($account, 'UTC');

    expect($dashboard['state'])->toBe(DashboardResults::STATE_READY)
        ->and(array_column($dashboard['figures'], 'value', 'key'))->toBe(['interactions' => 44, 'followers' => 1200]);

    $shared = SharedReport::factory()->create(['space_id' => $account->space_id]);

    $this->get($shared->url())
        ->assertOk()
        ->assertSeeInOrder(['Likes', 'Replies', 'Reposts', 'Interactions'])
        ->assertDontSee('Engagement rate');
});
