<?php

use App\Actions\DeleteUser;
use App\Jobs\RevokeGoogleBusinessAccess;
use App\Models\Account;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;

it('ends access at google when a profile is removed', function (Closure $remove) {
    Queue::fake([RevokeGoogleBusinessAccess::class]);
    $account = Account::factory()->googleBusiness('accounts/100')->create();

    $remove($account);

    Queue::assertPushedTimes(RevokeGoogleBusinessAccess::class, 1);
    Queue::assertPushed(
        RevokeGoogleBusinessAccess::class,
        fn (RevokeGoogleBusinessAccess $job) => $job->login === 'accounts/100' && $job->token === 'fake-google-business-refresh',
    );
})->with([
    'the profile' => [fn (Account $account) => test()->actingAs($account->space->user)
        ->deleteJson("/api/spaces/{$account->space_id}/accounts/{$account->id}")
        ->assertNoContent()],
    'its workspace' => [function (Account $account) {
        App\Models\Space::factory()->for($account->space->user)->create();

        test()->actingAs($account->space->user)
            ->deleteJson("/api/spaces/{$account->space_id}")
            ->assertNoContent();
    }],
    'its owner' => [fn (Account $account) => app(DeleteUser::class)->handle($account->space->user)],
]);

it('keeps access while another profile of the same login is connected, in any workspace', function () {
    Http::fake();
    Account::factory()->googleBusiness('accounts/100')->create();

    (new RevokeGoogleBusinessAccess('accounts/100', 'refresh-token'))->handle();

    Http::assertNothingSent();
});

it('revokes once nothing else uses the login', function () {
    Http::fake(['https://oauth2.googleapis.com/revoke' => Http::response([])]);
    Account::factory()->googleBusiness('accounts/900')->create();
    Account::factory()->googleBusiness('accounts/100')->create(['disconnected_at' => now()]);

    (new RevokeGoogleBusinessAccess('accounts/100', 'refresh-token'))->handle();

    Http::assertSentCount(1);
    Http::assertSent(fn ($request) => $request['token'] === 'refresh-token');
});
