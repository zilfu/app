<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\VerifyEmailCodeRequest;
use App\Services\EmailVerificationCode;
use Illuminate\Auth\Events\Verified;
use Illuminate\Foundation\Auth\EmailVerificationRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

/**
 * Confirming an email address, which is what unlocks the free trial.
 *
 * Verification gates the trial and nothing else: the app is not behind the
 * `verified` middleware, so customers from before this existed keep working
 * unverified. Every way out of here goes back through the paywall, which is
 * the one place that decides what a verified account gets next.
 */
class EmailVerificationController extends Controller
{
    private const RESENDS_PER_WINDOW = 3;

    private const RESEND_WINDOW_SECONDS = 600;

    public function notice(Request $request): Response|RedirectResponse
    {
        if ($request->user()->hasVerifiedEmail()) {
            return redirect()->route('paywall');
        }

        return inertia('auth/verify-email', [
            'email' => $request->user()->email,
        ]);
    }

    /**
     * EmailVerificationRequest checks the signed link belongs to whoever is
     * signed in, so a link opened in someone else's session is refused.
     */
    public function verify(EmailVerificationRequest $request): RedirectResponse
    {
        $request->fulfill();

        return redirect()->route('paywall');
    }

    /**
     * The code from the same email, for when it is read on another device. It
     * leaves by a full page load, as the link arrives by one: the paywall can
     * send the browser on to a page outside the app, such as a consent screen.
     */
    public function verifyCode(VerifyEmailCodeRequest $request, EmailVerificationCode $codes): SymfonyResponse
    {
        $user = $request->user();

        if (! $user->hasVerifiedEmail()) {
            if (! $codes->allowsTry($user)) {
                throw ValidationException::withMessages([
                    'code' => 'Too many tries. Open the link in the email, or try again in an hour.',
                ]);
            }

            if (! $codes->matches($user, $request->validated('code'))) {
                throw ValidationException::withMessages([
                    'code' => 'That code is wrong or has expired. Use the one in the newest email.',
                ]);
            }

            $user->markEmailAsVerified();
            $codes->forget($user);

            event(new Verified($user));
        }

        return Inertia::location(route('paywall'));
    }

    /**
     * Another copy of the email, a few per account per window. The address is
     * unproven until confirmed, which is the point of this flow, so without a
     * per-account cap anyone could sign up as someone else and flood them.
     */
    public function send(Request $request): RedirectResponse
    {
        $user = $request->user();

        if ($user->hasVerifiedEmail()) {
            return redirect()->route('paywall');
        }

        $key = "email-verification-resend:{$user->id}";

        if (RateLimiter::tooManyAttempts($key, self::RESENDS_PER_WINDOW)) {
            return back()->with('error', 'We just sent you an email. Please give it a few minutes before asking again.');
        }

        RateLimiter::hit($key, self::RESEND_WINDOW_SECONDS);
        $user->sendEmailVerificationNotification();

        return back()->with('success', 'We sent you a new code.');
    }
}
