<?php

use App\Enums\PostCreatedWith;
use App\Enums\ResendEvent;
use App\Jobs\SendResendEvent;
use App\Jobs\SubscribeToMailingList;
use App\Models\Account;
use App\Models\OrganizationInvitation;
use App\Models\Post;
use App\Models\Space;
use App\Models\User;
use App\Services\Posts\PostCreator;
use App\Services\ResendEvents;
use App\Services\ResendSegment;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;

it('reports the signup only after the contact has been created', function () {
    $user = User::factory()->create();

    $this->mock(ResendSegment::class)
        ->shouldReceive('subscribe')
        ->once()
        ->ordered();

    $this->mock(ResendEvents::class)
        ->shouldReceive('send')
        ->once()
        ->ordered()
        ->with(Mockery::on(fn (User $u) => $u->is($user)), ResendEvent::UserCreated, ['joined_via' => 'direct']);

    (new SubscribeToMailingList($user))->handle(app(ResendSegment::class), app(ResendEvents::class));
});

it('flags a signup that came through an organization invitation', function () {
    config(['services.resend.segment_id' => 'seg_123']);
    Queue::fake();
    $invitation = OrganizationInvitation::factory()->create();

    $invited = User::factory()->create(['email' => $invitation->email]);
    $organic = User::factory()->create();

    Queue::assertPushed(SubscribeToMailingList::class, fn (SubscribeToMailingList $job) => $job->user->is($invited) && $job->invited);
    Queue::assertPushed(SubscribeToMailingList::class, fn (SubscribeToMailingList $job) => $job->user->is($organic) && ! $job->invited);
});

it('reports the invitation flag to Resend', function () {
    $user = User::factory()->create();
    $this->mock(ResendSegment::class)->shouldReceive('subscribe')->once();
    $this->mock(ResendEvents::class)
        ->shouldReceive('send')
        ->once()
        ->with(Mockery::any(), ResendEvent::UserCreated, ['joined_via' => 'invitation']);

    (new SubscribeToMailingList($user, invited: true))->handle(app(ResendSegment::class), app(ResendEvents::class));
});

it('reports the first connected account and stays quiet for later ones', function () {
    Queue::fake();

    $space = Space::factory()->create();

    Account::factory()->for($space)->count(2)->create();

    Queue::assertPushed(SendResendEvent::class, 1);
    Queue::assertPushed(
        SendResendEvent::class,
        fn (SendResendEvent $job) => $job->event === ResendEvent::AccountConnected
            && $job->user->is($space->user),
    );
});

it('reports the first post and stays quiet for later ones', function () {
    Queue::fake();

    $user = User::factory()->create();
    $account = Account::factory()->for(Space::factory()->for($user))->create();

    Post::factory()->for($user)->for($account)->count(2)->create();

    $reported = Queue::pushed(
        SendResendEvent::class,
        fn (SendResendEvent $job) => $job->event === ResendEvent::PostCreated,
    );

    expect($reported)->toHaveCount(1);
    expect($reported->first()->user->is($user))->toBeTrue();
});

it('stays quiet for a later post made in another request', function () {
    Queue::fake();

    $user = User::factory()->create();
    $account = Account::factory()->for(Space::factory()->for($user))->create();

    Post::factory()->for($user)->for($account)->create();

    // What the framework does between requests and between queued jobs.
    app()->forgetScopedInstances();

    Post::factory()->for($user)->for($account)->create();

    $reported = Queue::pushed(
        SendResendEvent::class,
        fn (SendResendEvent $job) => $job->event === ResendEvent::PostCreated,
    );

    expect($reported)->toHaveCount(1);
});

it('checks for a first post once however many posts one submission creates', function () {
    Queue::fake();

    $space = Space::factory()->create();
    $accounts = Account::factory()->for($space)->count(4)->create(['social' => 'threads']);
    $author = $space->user;

    DB::flushQueryLog();
    DB::enableQueryLog();

    $created = app(PostCreator::class)->create([
        'space_id' => $space->id,
        'is_draft' => true,
        'items' => $accounts->map(fn (Account $account) => [
            'account_id' => $account->id,
            'main' => ['content' => 'Hello'],
            'children' => [['content' => 'Reply']],
        ])->all(),
    ], $author, PostCreatedWith::Web);

    $queries = collect(DB::getQueryLog())->pluck('query');

    DB::disableQueryLog();

    expect($created)->toHaveCount(4)
        ->and(Post::query()->where('user_id', $author->id)->count())->toBe(8);

    // Eight rows went in, parents and replies. One lookup each, not one per row.
    $authorLookups = $queries->filter(fn (string $query): bool => str_starts_with($query, 'select')
        && str_contains($query, 'from "users"'));
    $earlierPostChecks = $queries->filter(fn (string $query): bool => str_starts_with($query, 'select')
        && str_contains($query, 'from "posts"')
        && str_contains($query, '"user_id" = ?'));

    expect($authorLookups)->toHaveCount(1)
        ->and($earlierPostChecks)->toHaveCount(1);

    Queue::assertPushed(
        SendResendEvent::class,
        fn (SendResendEvent $job) => $job->event === ResendEvent::PostCreated && $job->user->is($author),
    );
});

it('omits an empty payload, which Resend rejects as an array', function () {
    config(['services.resend.segment_id' => 'seg_123']);

    $events = Mockery::mock();
    $client = Mockery::mock();
    $client->shouldReceive('events')->andReturn($events);
    app()->instance('resend', $client);

    $events->shouldReceive('send')
        ->once()
        ->with([
            'event' => 'account.connected',
            'email' => 'ada@example.com',
        ]);

    $user = new User(['name' => 'Ada Lovelace', 'email' => 'ada@example.com']);

    app(ResendEvents::class)->send($user, ResendEvent::AccountConnected);
});

it('sends a payload when there is one to send', function () {
    config(['services.resend.segment_id' => 'seg_123']);

    $events = Mockery::mock();
    $client = Mockery::mock();
    $client->shouldReceive('events')->andReturn($events);
    app()->instance('resend', $client);

    $events->shouldReceive('send')
        ->once()
        ->with([
            'event' => 'user.created',
            'email' => 'ada@example.com',
            'payload' => ['first_name' => 'Ada'],
        ]);

    $user = new User(['name' => 'Ada Lovelace', 'email' => 'ada@example.com']);

    app(ResendEvents::class)->send($user, ResendEvent::UserCreated, ['first_name' => 'Ada']);
});

it('does not touch Resend when no mailing list is configured', function () {
    config(['services.resend.segment_id' => null]);

    $client = Mockery::spy();
    app()->instance('resend', $client);

    $user = new User(['name' => 'Ada Lovelace', 'email' => 'ada@example.com']);

    app(ResendEvents::class)->send($user, ResendEvent::UserCreated);

    $client->shouldNotHaveReceived('events');
});
