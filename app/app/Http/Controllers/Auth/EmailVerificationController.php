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
 * Confirms an email address, which is only required for the free trial.
 *
 * Every action returns to the paywall, which decides what comes next.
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
     * EmailVerificationRequest checks that the signed link belongs to the
     * signed-in user.
     */
    public function verify(EmailVerificationRequest $request): RedirectResponse
    {
        $request->fulfill();

        return redirect()->route('paywall');
    }

    /**
     * Verify the code from the email, for people who read it on another device.
     *
     * Leaves by a full page load, because the paywall can send the browser
     * outside the app.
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
     * Send the email again.
     *
     * Limited per account, because the address isn't proven yet and could
     * belong to someone else.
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
