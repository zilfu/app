<?php

use App\Enums\OrganizationRole;
use App\Models\Account;
use App\Models\BioPage;
use App\Models\Post;
use App\Models\Slot;
use App\Models\Space;
use App\Models\User;
use App\Services\Analytics\Reporting\DashboardResults;
use Inertia\Testing\AssertableInertia;

beforeEach(function () {
    $this->travelTo('2026-12-26 12:00:00');

    $this->space = Space::factory()->create();
});

function dashboardResults(Account $account): array
{
    return app(DashboardResults::class)->for($account, 'UTC');
}

/** @return array<string, int|float|null> */
function dashboardDays(array $results, string $key): array
{
    return array_column(collect($results['figures'])->firstWhere('key', $key)['points'], 'value', 'date');
}

it('is the first page of the app', function () {
    $this->actingAs($this->space->user)->get('/')->assertRedirect('/dashboard');
    $this->actingAs($this->space->user)->get('/signin')->assertRedirect('/dashboard');
});

it('opens for a space with nothing in it', function () {
    $this->actingAs($this->space->user)
        ->get('/dashboard')
        ->assertOk()
        ->assertInertia(fn (AssertableInertia $page) => $page
            ->component('dashboard')
            ->has('accounts.data', 0)
            ->where('account_id', null)
            ->where('results', null)
            ->has('upcoming.data', 0)
            ->where('free_slots', [])
            ->where('bio_url', null)
            ->where('rating', null)
            ->where('review_url', null)
        );
});

it('defers the numbers of the chosen account', function () {
    [$first, $second] = Account::factory()->threads()->count(2)->for($this->space)->create();

    $this->actingAs($this->space->user)
        ->get("/dashboard?account_id={$second->id}")
        ->assertInertia(fn (AssertableInertia $page) => $page
            ->has('accounts.data', 2)
            ->where('account_id', $second->id)
            ->missing('results')
            ->loadDeferredProps(fn (AssertableInertia $reload) => $reload->where('results.state', 'never_published'))
        );
});

it('lists the next posts to go out, counting one sent to several accounts once', function () {
    $accounts = Account::factory()->count(2)->for($this->space)->create();
    $elsewhere = Account::factory()->create();

    $shared = ['cluster_id' => 'shared', 'scheduled_at' => now()->addDay()];
    Post::factory()->for($accounts[0])->create($shared);
    Post::factory()->for($accounts[1])->create($shared);

    foreach (range(2, 7) as $days) {
        Post::factory()->for($accounts[0])->create(['cluster_id' => "day-{$days}", 'scheduled_at' => now()->addDays($days)]);
    }

    Post::factory()->for($accounts[0])->create(['scheduled_at' => now()->subHour()]);
    Post::factory()->for($accounts[0])->draft()->create();
    Post::factory()->for($elsewhere)->create(['scheduled_at' => now()->addHour()]);

    $this->actingAs($this->space->user)
        ->get('/dashboard')
        ->assertInertia(fn (AssertableInertia $page) => $page
            ->where('upcoming.data', fn ($posts) => $posts->pluck('cluster_id')->all() === [
                'shared', 'shared', 'day-2', 'day-3', 'day-4', 'day-5',
            ])
        );
});

it('offers free posting times only to people who can write a post', function () {
    Slot::factory()->for($this->space)->create(['day_of_week' => 1, 'time' => '09:00']);

    $member = function (array $permissions): User {
        $user = User::factory()->create();
        $this->space->members()->attach($user->id, ['permissions' => $permissions, 'joined_at' => now()]);

        return $user;
    };

    $this->actingAs($member(OrganizationRole::Creator->permissionValues()))
        ->get('/dashboard')
        ->assertInertia(fn (AssertableInertia $page) => $page
            ->where('free_slots.0', '2026-12-28T09:00:00+00:00'));

    foreach ([OrganizationRole::Approver->permissionValues(), []] as $permissions) {
        $this->actingAs($member($permissions))
            ->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->where('free_slots', []));
    }
});

it('passes on the link page and the page to review Zilfu on', function () {
    config(['app.review_url' => 'https://example.com/review']);
    $bio = BioPage::factory()->for($this->space)->create();

    $this->actingAs($this->space->user)
        ->get('/dashboard')
        ->assertInertia(fn (AssertableInertia $page) => $page
            ->where('bio_url', $bio->public_url)
            ->where('review_url', 'https://example.com/review')
        );
});

describe('numbers', function () {
    it('gives reach, interactions and followers for each of the last 30 days', function () {
        $account = Account::factory()->threads()->for($this->space)->create(['analytics_fetched_at' => now()]);

        Post::factory()->for($account)->published()->create([
            'published_at' => now()->subDays(2),
            'analytics' => ['views' => 100, 'likes' => 8, 'replies' => 2],
        ]);
        Post::factory()->for($account)->published()->create([
            'published_at' => now()->subDays(30),
            'analytics' => ['views' => 900],
        ]);
        $account->snapshots()->create(['date' => now()->subDay()->startOfDay(), 'metrics' => ['followers' => 250]]);

        $results = dashboardResults($account);

        expect($results['state'])->toBe('ready')
            ->and(array_column($results['figures'], 'value', 'label'))
            ->toBe(['Views' => 100, 'Interactions' => 10, 'Followers' => 250])
            ->and(array_column($results['figures'], 'kind'))->toBe(['daily', 'daily', 'level']);

        $views = dashboardDays($results, 'views');

        expect($views)->toHaveCount(30)
            ->and(array_key_first($views))->toBe('2026-11-27')
            ->and(array_key_last($views))->toBe('2026-12-26')
            ->and($views['2026-12-24'])->toBe(100)
            ->and($views['2026-12-23'])->toBe(0)
            ->and(dashboardDays($results, 'interactions')['2026-12-24'])->toBe(10)
            ->and(dashboardDays($results, 'followers')['2026-12-25'])->toBe(250)
            // No reading is not the same as no followers.
            ->and(dashboardDays($results, 'followers')['2026-12-24'])->toBeNull();
    });

    it('scores a day the way the total is, without counting a network total twice', function () {
        $account = Account::factory()->for($this->space)->create(['social' => 'instagram', 'analytics_fetched_at' => now()]);

        Post::factory()->for($account)->published()->create([
            'published_at' => now()->subDay(),
            'analytics' => ['views' => 50, 'likes' => 5, 'comments' => 2, 'total_interactions' => 9],
        ]);
        Post::factory()->for($account)->published()->create([
            'published_at' => now()->subDay(),
            'analytics' => ['views' => 50, 'likes' => 3, 'comments' => 1],
        ]);

        $results = dashboardResults($account);
        $interactions = collect($results['figures'])->firstWhere('key', 'interactions');

        expect($interactions['value'])->toBe(13)
            ->and(array_sum(dashboardDays($results, 'interactions')))->toBe(13);
    });

    it('leaves out followers where the network does not give them', function () {
        $account = Account::factory()->for($this->space)->create(['social' => 'tiktok', 'analytics_fetched_at' => now()]);

        Post::factory()->for($account)->published()->create([
            'published_at' => now()->subDay(),
            'analytics' => ['views' => 50, 'likes' => 5],
        ]);

        expect(array_column(dashboardResults($account)['figures'], 'label'))->toBe(['Views', 'Interactions']);
    });

    it('says why there is nothing to show', function (?array $post, string $state) {
        $account = Account::factory()->threads()->for($this->space)->create();

        if ($post !== null) {
            Post::factory()->for($account)->published()->create($post);
        }

        expect(dashboardResults($account))->toBe(['state' => $state, 'figures' => []]);
    })->with([
        'nothing published yet' => [null, 'never_published'],
        'nothing published lately' => [['published_at' => '2026-10-01'], 'quiet'],
        'published but not collected' => [['published_at' => '2026-12-26 09:00:00'], 'collecting'],
    ]);
});

describe('rating', function () {
    it('keeps the last stars someone gave and records them', function () {
        $user = $this->space->user;
        $user->forceFill(['metadata' => ['other_flag' => 'kept']])->save();

        $this->actingAs($user)->from('/dashboard')->post('/rating', ['stars' => 2])->assertRedirect('/dashboard');
        $this->actingAs($user)->from('/dashboard')->post('/rating', ['stars' => 5]);

        expect($user->refresh()->appRating())->toBe(5)
            ->and($user->metadata['other_flag'])->toBe('kept')
            ->and(collect(session('ph_events'))->last())
            ->toMatchArray(['name' => 'app_rated', 'properties' => ['stars' => 5]]);
    });

    it('takes one to five stars', function (mixed $stars) {
        $this->actingAs($this->space->user)
            ->post('/rating', ['stars' => $stars])
            ->assertSessionHasErrors('stars');
    })->with([0, 6, null, 'many']);
});
