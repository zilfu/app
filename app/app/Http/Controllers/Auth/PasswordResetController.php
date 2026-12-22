<?php

namespace App\Http\Controllers\Auth;

use App\Actions\EndUserSessions;
use App\Actions\RevokeUserAccess;
use App\Http\Controllers\Controller;
use App\Http\Controllers\OAuth\ConnectLinkController;
use App\Http\Requests\Auth\ForgotPasswordRequest;
use App\Http\Requests\Auth\ResetPasswordRequest;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Password;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class PasswordResetController extends Controller
{
    /**
     * The broker's answer is dropped on purpose: saying that an address has no
     * account, or was just sent a link, tells a stranger who uses the app.
     */
    public function send(ForgotPasswordRequest $request): RedirectResponse
    {
        Password::sendResetLink($request->validated());

        return back()->with('success', 'If that address has an account, we sent it a link to choose a new password.');
    }

    /** The URL is a credential here too, so the page gets a connect link's protection. */
    public function edit(Request $request, string $token): Response
    {
        return ConnectLinkController::protect(inertia('auth/reset-password', [
            'token' => $token,
            'email' => $request->string('email')->value(),
        ]), $request);
    }

    /**
     * Leaves by a full page load. An in-app redirect would keep the page's
     * no-referrer policy, and a mistyped password on /signin would then be
     * sent back here instead of to the form it came from.
     */
    public function update(ResetPasswordRequest $request, RevokeUserAccess $revokeAccess, EndUserSessions $endSessions): Response
    {
        $status = Password::reset($request->validated(), function (User $user, string $password) use ($revokeAccess, $endSessions): void {
            /**
             * Opening the link proves who owns the address. Signup does not, so
             * an unverified account may be someone else's making, and what they
             * set up goes, as it does when Google proves the same thing. On a
             * verified account the API keys and connected assistants stay.
             */
            if ($user->hasVerifiedEmail()) {
                $endSessions->handle($user);
            } else {
                $revokeAccess->handle($user);
                $user->markEmailAsVerified();
            }

            $user->update(['password' => $password]);
        });

        if ($status !== Password::PASSWORD_RESET) {
            return Inertia::location(redirect()->route('password.request')
                ->with('error', 'This link has expired or was already used. Ask for a new one below.'));
        }

        /** The link also opens in a browser that is signed in, where /signin would bounce. */
        if (Auth::check()) {
            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return Inertia::location(redirect()->route('login')
            ->with('success', 'Your password was changed. Sign in with the new one.'));
    }
}
