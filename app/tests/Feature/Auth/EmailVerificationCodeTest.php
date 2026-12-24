<?php

use App\Mail\Account\VerifyEmailAddress;
use App\Models\User;
use Illuminate\Auth\Events\Verified;
use Illuminate\Contracts\Queue\ShouldBeEncrypted;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Mail;

beforeEach(function () {
    Mail::fake();
});

/** Ask for the email and read the code in it. */
function mailedVerificationCode(User $user): string
{
    $user->sendEmailVerificationNotification();

    return Mail::queued(VerifyEmailAddress::class, fn (VerifyEmailAddress $mail) => $mail->user->is($user))->last()->code;
}

/** A well-formed code that is not the one given. */
function wrongVerificationCode(string $code): string
{
    return $code === '000000' ? '000001' : '000000';
}

const WRONG_CODE = 'That code is wrong or has expired. Use the one in the newest email.';

const TOO_MANY_TRIES = 'Too many tries. Open the link in the email, or try again in an hour.';

it('mails a six-digit code next to the link', function () {
    $user = User::factory()->unverified()->create();
    $code = mailedVerificationCode($user);

    expect($code)->toMatch('/^\d{6}$/');

    Mail::assertQueued(VerifyEmailAddress::class, function (VerifyEmailAddress $mail) use ($code) {
        $mail->assertSeeInHtml($code);
        $mail->assertSeeInText($code);
        $mail->assertSeeInText('/email/verify/');
        $mail->assertSeeInText('expire in 60 minutes');

        return $mail instanceof ShouldBeEncrypted;
    });
});

it('confirms the address with the code and goes on to the paywall', function () {
    Event::fake([Verified::class]);
    $user = User::factory()->unverified()->create();
    $code = mailedVerificationCode($user);

    $this->actingAs($user)->post('/email/verify', ['code' => $code])->assertRedirect(route('paywall'));

    expect($user->fresh()->hasVerifiedEmail())->toBeTrue();
    Event::assertDispatchedTimes(Verified::class, 1);
});

it('leaves the page by a full load', function () {
    $user = User::factory()->unverified()->create();
    $code = mailedVerificationCode($user);

    $this->actingAs($user)
        ->withHeaders(['X-Inertia' => 'true'])
        ->post('/email/verify', ['code' => $code])
        ->assertStatus(409)
        ->assertHeader('X-Inertia-Location', route('paywall'));
});

it('refuses a wrong code', function () {
    $user = User::factory()->unverified()->create();
    $code = mailedVerificationCode($user);

    $this->actingAs($user)->post('/email/verify', ['code' => wrongVerificationCode($code)])
        ->assertSessionHasErrors(['code' => WRONG_CODE]);

    expect($user->fresh()->hasVerifiedEmail())->toBeFalse();
});

it('refuses anything that is not six digits', function (mixed $code) {
    $this->actingAs(User::factory()->unverified()->create())
        ->post('/email/verify', ['code' => $code])
        ->assertSessionHasErrors(['code' => 'Enter the 6-digit code from the email.']);
})->with([null, '', '12345', '1234567', 'abcdef', [['123456']]]);

it('refuses a code once its hour is over', function () {
    $user = User::factory()->unverified()->create();
    $code = mailedVerificationCode($user);

    $this->travel(61)->minutes();

    $this->actingAs($user)->post('/email/verify', ['code' => $code])->assertSessionHasErrors(['code' => WRONG_CODE]);
});

it('refuses a code mailed to another account or another address', function () {
    $user = User::factory()->unverified()->create();
    $other = User::factory()->unverified()->create();
    $code = mailedVerificationCode($other);

    $this->actingAs($user)->post('/email/verify', ['code' => $code])->assertSessionHasErrors(['code' => WRONG_CODE]);

    $other->update(['email' => 'someone-else@example.com']);
    $this->actingAs($other)->post('/email/verify', ['code' => $code])->assertSessionHasErrors(['code' => WRONG_CODE]);
});

it('only takes the code from the newest email', function () {
    $user = User::factory()->unverified()->create();
    $first = mailedVerificationCode($user);

    // Two random codes can be the same, once in a million.
    do {
        $second = mailedVerificationCode($user);
    } while ($second === $first);

    $this->actingAs($user)->post('/email/verify', ['code' => $first])->assertSessionHasErrors(['code' => WRONG_CODE]);
    $this->actingAs($user)->post('/email/verify', ['code' => $second])->assertRedirect(route('paywall'));
});

it('stops taking codes after five tries, even a new one, until the hour is over', function () {
    $user = User::factory()->unverified()->create();
    $wrong = wrongVerificationCode(mailedVerificationCode($user));

    foreach (range(1, 5) as $try) {
        $this->actingAs($user)->post('/email/verify', ['code' => $wrong])->assertSessionHasErrors(['code' => WRONG_CODE]);
    }

    $code = mailedVerificationCode($user);
    $this->actingAs($user)->post('/email/verify', ['code' => $code])->assertSessionHasErrors(['code' => TOO_MANY_TRIES]);
    expect($user->fresh()->hasVerifiedEmail())->toBeFalse();

    $this->travel(61)->minutes();

    $code = mailedVerificationCode($user);
    $this->actingAs($user)->post('/email/verify', ['code' => $code])->assertRedirect(route('paywall'));
    expect($user->fresh()->hasVerifiedEmail())->toBeTrue();
});

it('keeps counting tries when the account is deleted and made again', function () {
    $user = User::factory()->unverified()->create(['email' => 'jane@example.com']);
    $wrong = wrongVerificationCode(mailedVerificationCode($user));

    foreach (range(1, 5) as $try) {
        $this->actingAs($user)->post('/email/verify', ['code' => $wrong]);
    }

    $user->delete();
    $again = User::factory()->unverified()->create(['email' => 'jane@example.com']);

    $this->actingAs($again)->post('/email/verify', ['code' => mailedVerificationCode($again)])
        ->assertSessionHasErrors(['code' => TOO_MANY_TRIES]);
});

it('sends someone already confirmed on to the paywall, whatever the code', function () {
    $this->actingAs(User::factory()->create())
        ->post('/email/verify', ['code' => '123456'])
        ->assertRedirect(route('paywall'));
});

it('needs someone signed in', function () {
    $this->post('/email/verify', ['code' => '123456'])->assertRedirect(route('login'));
});
