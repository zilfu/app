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
     * Never tell whether the address has an account.
     */
    public function send(ForgotPasswordRequest $request): RedirectResponse
    {
        Password::sendResetLink($request->validated());

        return back()->with('success', 'If that address has an account, we sent it a link to choose a new password.');
    }

    /**
     * The URL is a credential, so this page is protected like a connect link.
     */
    public function edit(Request $request, string $token): Response
    {
        return ConnectLinkController::protect(inertia('auth/reset-password', [
            'token' => $token,
            'email' => $request->string('email')->value(),
        ]), $request);
    }

    /**
     * Leaves by a full page load, because an in-app redirect would keep this
     * page's no-referrer policy and break the errors on /signin.
     */
    public function update(ResetPasswordRequest $request, RevokeUserAccess $revokeAccess, EndUserSessions $endSessions): Response
    {
        $status = Password::reset($request->validated(), function (User $user, string $password) use ($revokeAccess, $endSessions): void {
            /**
             * The link proves who owns the address. An unverified account may
             * have been made by someone else, so everything they set up is
             * removed.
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

        /**
         * The link may open in a signed-in browser, where /signin would
         * redirect away.
         */
        if (Auth::check()) {
            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return Inertia::location(redirect()->route('login')
            ->with('success', 'Your password was changed. Sign in with the new one.'));
    }
}
