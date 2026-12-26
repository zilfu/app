<?php

use App\Enums\Analytics\MetricUnavailableReason;
use App\Models\Account;
use App\Models\Post;
use App\Models\Space;
use App\Services\Analytics\Metrics\MetricHealthRecorder;
use Illuminate\Support\Str;

it('downloads a csv of post metrics', function () {
    $space = Space::factory()->create();
    $account = Account::factory()->threads()->for($space)->create([
        'display_name' => 'Nova Studio',
        'analytics_fetched_at' => now(),
    ]);

    Post::factory()->for($space->user)->for($account)->published()->create([
        'published_at' => now()->subDay(),
        'content' => 'Hello analytics world',
        'analytics' => ['views' => 500, 'likes' => 42],
    ]);

    $response = $this->actingAs($space->user)
        ->withCookie('space_id', (string) $space->id)
        ->get('/analytics/export?from='.now()->subDays(7)->toDateString().'&to='.now()->toDateString());

    $response->assertOk();
    $response->assertDownload('analytics-nova-studio-'.now()->subDays(7)->toDateString().'-to-'.now()->toDateString().'.csv');
    $response->assertHeader('Content-Type', 'text/csv; charset=UTF-8');

    $content = $response->streamedContent();

    expect(str_starts_with($content, "\xEF\xBB\xBF"))->toBeTrue()
        ->and($content)->toContain('Hello analytics world')
        ->toContain($account->display_name)
        ->toContain('threads')
        ->toContain('500')
        ->toContain('42');
});

it('names its columns after the declared metric catalogue', function () {
    $space = Space::factory()->create();
    $account = Account::factory()->threads()->for($space)->create(['analytics_fetched_at' => now()]);

    Post::factory()->for($space->user)->for($account)->published()->create([
        'published_at' => now()->subDay(),
        'content' => 'Partial metrics',
        'analytics' => ['views' => 500, 'likes' => 42],
    ]);

    $content = $this->actingAs($space->user)
        ->withCookie('space_id', (string) $space->id)
        ->get('/analytics/export')
        ->streamedContent();

    $lines = explode("\n", $content);

    expect(trim($lines[0]))->toBe("\xEF\xBB\xBF".'"published_at (UTC)",account,platform,content,Views,Likes,Replies,Reposts,Quotes,Shares')
        ->and(trim($lines[1]))->toEndWith('500,42,,,,');
});

it('labels each platform column in that platform own vocabulary', function () {
    $space = Space::factory()->create();
    $account = Account::factory()->facebook()->for($space)->create(['analytics_fetched_at' => now()]);

    Post::factory()->for($space->user)->for($account)->published()->create([
        'published_at' => now()->subDay(),
        'analytics' => ['likes' => 5],
    ]);

    $content = $this->actingAs($space->user)
        ->withCookie('space_id', (string) $space->id)
        ->get('/analytics/export')
        ->streamedContent();

    expect($content)->toContain('"Like reactions"')
        ->not->toContain(',likes,');
});

it('pins the youtube column set to its declared catalogue', function () {
    $space = Space::factory()->create();
    $account = Account::factory()->youtube()->for($space)->create(['analytics_fetched_at' => now()]);

    Post::factory()->for($space->user)->for($account)->published()->create([
        'published_at' => now()->subDay(),
        'analytics' => ['views' => 800, 'likes' => 30, 'comments' => 10],
    ]);

    $content = $this->actingAs($space->user)
        ->withCookie('space_id', (string) $space->id)
        ->get('/analytics/export')
        ->streamedContent();

    $lines = explode("\n", $content);

    expect(trim($lines[0]))->toBe("\xEF\xBB\xBF".'"published_at (UTC)",account,platform,content,Views,Likes,Comments')
        ->and(trim($lines[1]))->toEndWith('800,30,10');
});

it('neutralizes spreadsheet formulas in exported content', function () {
    $space = Space::factory()->create();
    $account = Account::factory()->threads()->for($space)->create();

    Post::factory()->for($space->user)->for($account)->published()->create([
        'published_at' => now()->subDay(),
        'content' => '=HYPERLINK("http://evil.test","click")',
        'analytics' => ['views' => 1],
    ]);

    $content = $this->actingAs($space->user)
        ->withCookie('space_id', (string) $space->id)
        ->get('/analytics/export')
        ->streamedContent();

    expect($content)->toContain('\'=HYPERLINK')
        ->not->toContain(',"=HYPERLINK');
});

it('exports timestamps in the space timezone', function () {
    $space = Space::factory()->for(\App\Models\Organization::factory()->state(['timezone' => 'Europe/Athens']))->create();
    $account = Account::factory()->threads()->for($space)->create();

    $publishedAt = now('UTC')->subDay()->setTime(22, 0);

    Post::factory()->for($space->user)->for($account)->published()->create([
        'published_at' => $publishedAt,
        'analytics' => ['views' => 1],
    ]);

    $content = $this->actingAs($space->user)
        ->withCookie('space_id', (string) $space->id)
        ->get('/analytics/export')
        ->streamedContent();

    expect($content)->toContain('published_at (Europe/Athens)')
        ->toContain($publishedAt->copy()->setTimezone('Europe/Athens')->toDateTimeString());
});

it('exports the requested account only', function () {
    $space = Space::factory()->create();
    $account = Account::factory()->threads()->for($space)->create();
    $otherAccount = Account::factory()->threads()->for($space)->create();

    Post::factory()->for($space->user)->for($account)->published()->create([
        'published_at' => now()->subDay(),
        'content' => 'Included post',
        'analytics' => ['views' => 1],
    ]);

    Post::factory()->for($space->user)->for($otherAccount)->published()->create([
        'published_at' => now()->subDay(),
        'content' => 'Excluded post',
        'analytics' => ['views' => 1],
    ]);

    $response = $this->actingAs($space->user)
        ->withCookie('space_id', (string) $space->id)
        ->get('/analytics/export?account_id='.$account->id);

    $response->assertOk();

    expect($response->streamedContent())->toContain('Included post')
        ->not->toContain('Excluded post');
});

it('reads the first account out of a legacy multi-select link', function () {
    $space = Space::factory()->create();
    $account = Account::factory()->threads()->for($space)->create();
    $otherAccount = Account::factory()->threads()->for($space)->create();

    Post::factory()->for($space->user)->for($account)->published()->create([
        'published_at' => now()->subDay(),
        'content' => 'Included post',
        'analytics' => ['views' => 1],
    ]);

    Post::factory()->for($space->user)->for($otherAccount)->published()->create([
        'published_at' => now()->subDay(),
        'content' => 'Excluded post',
        'analytics' => ['views' => 1],
    ]);

    $response = $this->actingAs($space->user)
        ->withCookie('space_id', (string) $space->id)
        ->get('/analytics/export?account_ids[]='.$account->id.'&account_ids[]='.$otherAccount->id);

    $response->assertOk();

    expect($response->streamedContent())->toContain('Included post')
        ->not->toContain('Excluded post');
});

it('exports one account when none is requested', function () {
    $space = Space::factory()->create();
    $quiet = Account::factory()->threads()->for($space)->create(['display_name' => 'Quiet']);
    $busy = Account::factory()->threads()->for($space)->create(['display_name' => 'Busy']);

    Post::factory()->for($space->user)->for($quiet)->published()->create([
        'published_at' => now()->subDays(30),
        'content' => 'Stale post',
        'analytics' => ['views' => 1],
    ]);

    Post::factory()->for($space->user)->for($busy)->published()->create([
        'published_at' => now()->subDay(),
        'content' => 'Recent post',
        'analytics' => ['views' => 1],
    ]);

    $content = $this->actingAs($space->user)
        ->withCookie('space_id', (string) $space->id)
        ->get('/analytics/export?from='.now()->subDays(60)->toDateString().'&to='.now()->toDateString())
        ->streamedContent();

    expect($content)->toContain('Recent post')
        ->not->toContain('Stale post');
});

it('cannot export an account from another space', function () {
    $space = Space::factory()->create();
    $account = Account::factory()->threads()->for($space)->create(['analytics_fetched_at' => now()]);

    Post::factory()->for($space->user)->for($account)->published()->create([
        'published_at' => now()->subDay(),
        'content' => 'Own post',
        'analytics' => ['views' => 1],
    ]);

    $otherSpace = Space::factory()->create();
    $foreignAccount = Account::factory()->threads()->for($otherSpace)->create();

    Post::factory()->for($otherSpace->user)->for($foreignAccount)->published()->create([
        'published_at' => now()->subDay(),
        'content' => 'Foreign secret post',
        'analytics' => ['views' => 1],
    ]);

    $this->actingAs($space->user)
        ->withCookie('space_id', (string) $space->id)
        ->get('/analytics/export?account_id='.$foreignAccount->id)
        ->assertNotFound();
});

it('cannot export an account id that no longer exists', function () {
    $space = Space::factory()->create();
    $account = Account::factory()->threads()->for($space)->create(['analytics_fetched_at' => now()]);

    Post::factory()->for($space->user)->for($account)->published()->create([
        'published_at' => now()->subDay(),
        'content' => 'Own post',
        'analytics' => ['views' => 1],
    ]);

    $this->actingAs($space->user)
        ->withCookie('space_id', (string) $space->id)
        ->get('/analytics/export?account_id='.($account->id + 999))
        ->assertNotFound();
});

it('rejects legacy account ids from another space', function () {
    $space = Space::factory()->create();
    Account::factory()->threads()->for($space)->create();

    $otherSpace = Space::factory()->create();
    $foreignAccount = Account::factory()->threads()->for($otherSpace)->create();

    Post::factory()->for($otherSpace->user)->for($foreignAccount)->published()->create([
        'published_at' => now()->subDay(),
        'content' => 'Foreign secret post',
        'analytics' => ['views' => 1],
    ]);

    $this->actingAs($space->user)
        ->withCookie('space_id', (string) $space->id)
        ->get('/analytics/export?account_ids[]='.$foreignAccount->id)
        ->assertNotFound();
});

it('exports a blank cell for a metric whose health serves no value', function () {
    $space = Space::factory()->create();
    $account = Account::factory()->threads()->for($space)->create(['analytics_fetched_at' => now()]);

    app(MetricHealthRecorder::class)->unavailable($account, ['views'], MetricUnavailableReason::MetricDeprecated);

    Post::factory()->for($space->user)->for($account->refresh())->published()->create([
        'published_at' => now()->subDay(),
        'content' => 'Flagged metrics',
        'analytics' => ['views' => 500, 'likes' => 42],
    ]);

    $content = $this->actingAs($space->user)
        ->withCookie('space_id', (string) $space->id)
        ->get('/analytics/export')
        ->streamedContent();

    $lines = explode("\n", $content);

    expect(trim($lines[0]))->toContain('"Views (unavailable: metric_deprecated)"')
        ->and(trim($lines[1]))->toEndWith(',,42,,,,')
        ->and($content)->not->toContain('500');
});

it('names the exported account in the filename', function () {
    $space = Space::factory()->create();
    $account = Account::factory()->threads()->for($space)->create(['display_name' => 'Acme HQ / Main']);

    $this->actingAs($space->user)
        ->withCookie('space_id', (string) $space->id)
        ->get('/analytics/export?from='.now()->subDays(7)->toDateString().'&to='.now()->toDateString())
        ->assertDownload('analytics-acme-hq-main-'.now()->subDays(7)->toDateString().'-to-'.now()->toDateString().'.csv');

    expect(Str::slug($account->display_name))->toBe('acme-hq-main');
});

it('exports headers only for a space with no accounts', function () {
    $space = Space::factory()->create();

    $content = $this->actingAs($space->user)
        ->withCookie('space_id', (string) $space->id)
        ->get('/analytics/export')
        ->streamedContent();

    expect(trim($content))->toBe("\xEF\xBB\xBF".'"published_at (UTC)",account,platform,content');
});

it('requires authentication', function () {
    $this->get('/analytics/export')->assertRedirect();
});
