<?php

use App\Mail\Account\ResetPassword;
use App\Models\User;
use Illuminate\Contracts\Queue\ShouldBeEncrypted;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Password;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    Mail::fake();
});

const RESET_REPLY = 'If that address has an account, we sent it a link to choose a new password.';

it('emails a link that opens the page for a new password', function () {
    $user = User::factory()->create(['email' => 'jane@example.com']);

    $this->get('/forgot-password')->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('auth/forgot-password'));

    $this->from('/forgot-password')->post('/forgot-password', ['email' => 'Jane@Example.com'])
        ->assertRedirect('/forgot-password')
        ->assertSessionHas('success', RESET_REPLY);

    Mail::assertQueued(ResetPassword::class, function (ResetPassword $mail) use ($user) {
        $url = route('password.reset', ['token' => $mail->token, 'email' => $user->email]);
        $mail->assertSeeInHtml($url);
        $mail->assertSeeInText('expires in 60 minutes');

        $this->get($url)->assertOk()
            ->assertHeader('Referrer-Policy', 'no-referrer')
            ->assertViewHas('clientPage', true)
            ->assertInertia(fn (Assert $page) => $page
                ->component('auth/reset-password')
                ->where('token', $mail->token)
                ->where('email', 'jane@example.com'));

        return $mail->hasTo('jane@example.com') && $mail instanceof ShouldBeEncrypted;
    });
});

it('answers the same for an address without an account and one that just got a link', function () {
    User::factory()->create(['email' => 'jane@example.com']);

    foreach (['jane@example.com', 'jane@example.com', 'nobody@example.com'] as $email) {
        $this->post('/forgot-password', ['email' => $email])
            ->assertSessionHasNoErrors()
            ->assertSessionHas('success', RESET_REPLY);
    }

    Mail::assertQueuedCount(1);
});

it('limits how many links can be requested for one address', function () {
    for ($i = 1; $i <= 5; $i++) {
        $this->withServerVariables(['REMOTE_ADDR' => "192.0.2.{$i}"])
            ->post('/forgot-password', ['email' => 'jane@example.com'])
            ->assertRedirect();
    }

    $this->withServerVariables(['REMOTE_ADDR' => '192.0.2.6'])
        ->post('/forgot-password', ['email' => 'jane@example.com'])
        ->assertTooManyRequests();
});

it('sets the new password, ends every session and keeps the api key', function () {
    config(['session.driver' => 'database']);
    $user = User::factory()->create(['email' => 'jane@example.com', 'remember_token' => 'old-cookie']);
    $key = $user->primaryApiToken()->secret;
    DB::table('sessions')->insert([
        'id' => 'other-device', 'user_id' => $user->id, 'payload' => '', 'last_activity' => time(),
    ]);
    $token = Password::createToken($user);

    $this->post('/reset-password', ['token' => $token, 'email' => 'Jane@Example.com', 'password' => 'new-password'])
        ->assertRedirect('/signin')
        ->assertSessionHas('success', 'Your password was changed. Sign in with the new one.');

    $this->assertGuest();
    $fresh = $user->fresh();
    expect(Hash::check('new-password', $fresh->password))->toBeTrue()
        ->and($fresh->remember_token)->not->toBe('old-cookie')
        ->and($fresh->primaryApiToken()->secret)->toBe($key)
        ->and(DB::table('sessions')->where('id', 'other-device')->exists())->toBeFalse();

    $this->post('/signin', ['email' => 'jane@example.com', 'password' => 'new-password']);
    $this->assertAuthenticatedAs($user);
});

it('verifies an unverified account and drops what its creator set up', function () {
    $user = User::factory()->unverified()->create(['password' => 'attacker-password']);
    $key = $user->primaryApiToken()->secret;
    $user->createToken('cli');

    $this->post('/reset-password', [
        'token' => Password::createToken($user), 'email' => $user->email, 'password' => 'new-password',
    ])->assertRedirect('/signin');

    $fresh = $user->fresh();
    expect($fresh->hasVerifiedEmail())->toBeTrue()
        ->and(Hash::check('new-password', $fresh->password))->toBeTrue()
        ->and($fresh->tokens()->count())->toBe(1)
        ->and($fresh->primaryApiToken()->secret)->not->toBe($key);
});

it('gives an account made with Google a password', function () {
    $user = User::factory()->create(['google_id' => 'google-1', 'password' => null]);

    $this->post('/reset-password', [
        'token' => Password::createToken($user), 'email' => $user->email, 'password' => 'new-password',
    ])->assertRedirect('/signin');

    expect(Hash::check('new-password', $user->fresh()->password))->toBeTrue()
        ->and($user->fresh()->google_id)->toBe('google-1');
});

it('signs out a browser that opened the link while signed in', function () {
    $user = User::factory()->create();
    $token = Password::createToken($user);

    $this->actingAs($user)->get("/reset-password/{$token}?email={$user->email}")->assertOk();
    $this->actingAs($user)
        ->post('/reset-password', ['token' => $token, 'email' => $user->email, 'password' => 'new-password'])
        ->assertRedirect('/signin')
        ->assertSessionHas('success');

    $this->assertGuest();
});

it('refuses a link that is used, expired, invented or for another account', function (Closure $request) {
    $user = User::factory()->create(['password' => 'old-password']);

    $this->post('/reset-password', [...$request($user), 'password' => 'new-password'])
        ->assertRedirect('/forgot-password')
        ->assertSessionHas('error', 'This link has expired or was already used. Ask for a new one below.');

    expect(Hash::check('old-password', $user->fresh()->password))->toBeTrue();
})->with([
    'used' => [function (User $user) {
        $token = Password::createToken($user);
        Password::deleteToken($user);

        return ['token' => $token, 'email' => $user->email];
    }],
    'expired' => [function (User $user) {
        $token = Password::createToken($user);
        test()->travel(61)->minutes();

        return ['token' => $token, 'email' => $user->email];
    }],
    'invented' => [fn (User $user) => ['token' => 'made-up', 'email' => $user->email]],
    'another account' => [fn (User $user) => [
        'token' => Password::createToken(User::factory()->create()), 'email' => $user->email,
    ]],
    'no account' => [fn (User $user) => ['token' => 'made-up', 'email' => 'nobody@example.com']],
]);

it('leaves the reset page by a full page load', function () {
    $user = User::factory()->create();

    $this->post('/reset-password', [
        'token' => Password::createToken($user), 'email' => $user->email, 'password' => 'new-password',
    ], ['X-Inertia' => 'true'])
        ->assertStatus(409)
        ->assertHeader('X-Inertia-Location', route('login'));

    $this->get('/signin')->assertInertia(fn (Assert $page) => $page
        ->where('flash.success', 'Your password was changed. Sign in with the new one.'));
});

it('needs a password of at least 8 characters', function () {
    $user = User::factory()->create();

    $this->post('/reset-password', [
        'token' => Password::createToken($user), 'email' => $user->email, 'password' => 'short',
    ])->assertSessionHasErrors('password');
});
