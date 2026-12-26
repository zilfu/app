<?php

use App\Actions\DeleteUser;
use App\Jobs\RevokeYouTubeAccess;
use App\Models\Account;
use App\Models\Space;
use App\Models\User;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;

function assertYouTubeRevocationQueued(Account $account): void
{
    Queue::assertPushed(
        RevokeYouTubeAccess::class,
        fn (RevokeYouTubeAccess $job) => $job->sid === $account->sid && $job->token === 'fake-youtube-refresh',
    );
}

it('ends access at google when a channel is disconnected', function () {
    Queue::fake([RevokeYouTubeAccess::class]);
    $account = Account::factory()->youtube()->create();

    $this->actingAs($account->space->user)
        ->deleteJson("/api/spaces/{$account->space_id}/accounts/{$account->id}")
        ->assertNoContent();

    Queue::assertPushedTimes(RevokeYouTubeAccess::class, 1);
    assertYouTubeRevocationQueued($account);
});

it('leaves google alone when another network is disconnected', function () {
    Queue::fake([RevokeYouTubeAccess::class]);
    $account = Account::factory()->threads()->create();

    $this->actingAs($account->space->user)
        ->deleteJson("/api/spaces/{$account->space_id}/accounts/{$account->id}")
        ->assertNoContent();

    Queue::assertNotPushed(RevokeYouTubeAccess::class);
});

it('ends access for the channels of a deleted workspace', function () {
    Queue::fake([RevokeYouTubeAccess::class]);
    $owner = User::factory()->create();
    $space = Space::factory()->for($owner)->create();
    $kept = Space::factory()->for($owner)->create();
    $account = Account::factory()->youtube()->for($space)->create();
    Account::factory()->youtube()->for($kept)->create();

    $this->actingAs($owner)
        ->deleteJson("/api/spaces/{$space->id}")
        ->assertNoContent();

    Queue::assertPushedTimes(RevokeYouTubeAccess::class, 1);
    assertYouTubeRevocationQueued($account);
});

it('ends access for the channels of deleted users', function (Closure $delete) {
    Queue::fake([RevokeYouTubeAccess::class]);
    $account = Account::factory()->youtube()->create();
    Account::factory()->youtube()->create();

    $delete($account->space->user);

    Queue::assertPushedTimes(RevokeYouTubeAccess::class, 1);
    assertYouTubeRevocationQueued($account);
})->with([
    'one user' => [fn (User $user) => app(DeleteUser::class)->handle($user)],
    'a selection' => [fn (User $user) => app(DeleteUser::class)->handleMany(collect([$user]))],
]);

it('keeps access when the deletion rolls back', function () {
    Queue::fake([RevokeYouTubeAccess::class]);
    $account = Account::factory()->youtube()->create();

    try {
        DB::transaction(function () use ($account) {
            app(DeleteUser::class)->handle($account->space->user);

            throw new RuntimeException('caller rolls back');
        });
    } catch (RuntimeException) {
    }

    expect($account->fresh())->not->toBeNull();
    Queue::assertNotPushed(RevokeYouTubeAccess::class);
});

it('revokes the token in the request body', function () {
    Http::fake(['https://oauth2.googleapis.com/revoke' => Http::response([])]);

    (new RevokeYouTubeAccess('UC-gone', 'refresh-token'))->handle();

    Http::assertSentCount(1);
    Http::assertSent(fn ($request) => $request->method() === 'POST'
        && $request->url() === 'https://oauth2.googleapis.com/revoke'
        && $request->isForm()
        && $request['token'] === 'refresh-token');
});

it('keeps access while the channel is connected again', function () {
    Http::fake();
    $account = Account::factory()->youtube()->create();

    (new RevokeYouTubeAccess($account->sid, 'refresh-token'))->handle();

    Http::assertNothingSent();
});

it('still revokes when the only other connection is already dead', function () {
    Http::fake(['https://oauth2.googleapis.com/revoke' => Http::response([])]);
    $account = Account::factory()->youtube()->create(['disconnected_at' => now()]);

    (new RevokeYouTubeAccess($account->sid, 'refresh-token'))->handle();

    Http::assertSentCount(1);
});

it('accepts a token google no longer knows', function () {
    Http::fake(['https://oauth2.googleapis.com/revoke' => Http::response(['error' => 'invalid_token'], 400)]);

    (new RevokeYouTubeAccess('UC-gone', 'refresh-token'))->handle();

    Http::assertSentCount(1);
});

it('fails so the queue retries when google is unavailable', function () {
    Http::fake(['https://oauth2.googleapis.com/revoke' => Http::response('', 503)]);

    (new RevokeYouTubeAccess('UC-gone', 'refresh-token'))->handle();
})->throws(RequestException::class);
