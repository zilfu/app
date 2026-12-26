<?php

namespace App\Http\Controllers\Auth;

use App\Actions\EnsurePersonalSpace;
use App\Actions\RecordSignup;
use App\Actions\RevokeUserAccess;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\Registration;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Laravel\Socialite\Socialite;
use Laravel\Socialite\Two\InvalidStateException;
use Symfony\Component\HttpFoundation\RedirectResponse as SymfonyRedirectResponse;

class GoogleAuthController extends Controller
{
    /**
     * Determine if this server has a Google sign-in app.
     */
    public static function isConfigured(): bool
    {
        return filled(config('services.google.client_id'))
            && filled(config('services.google.client_secret'))
            && filled(config('services.google.redirect'));
    }

    public function redirect(): SymfonyRedirectResponse
    {
        return Socialite::driver('google')->redirect();
    }

    public function callback(Request $request, RecordSignup $recordSignup, EnsurePersonalSpace $personalSpace, RevokeUserAccess $revokeAccess, Registration $registration): RedirectResponse
    {
        /**
         * Google sends people back without a code when they cancel.
         */
        if ($request->filled('error')) {
            return $this->unfinished();
        }

        try {
            $googleUser = Socialite::driver('google')->user();
        } catch (InvalidStateException) {
            /**
             * The session that started the sign-in is gone. It expired, the
             * callback was opened twice, or it was opened in another browser.
             */
            return $this->unfinished();
        }

        $providerEmail = $googleUser->getEmail();

        if (! is_string($providerEmail) || trim($providerEmail) === '') {
            return redirect()->route('login')
                ->with('error', 'Google did not provide an email address. Please try another sign-in method.');
        }

        /**
         * An address Google hasn't verified proves nothing, so it can neither
         * claim an account nor create a verified one.
         */
        $emailVerified = data_get($googleUser->getRaw(), 'email_verified');

        if ($emailVerified !== null && filter_var($emailVerified, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE) !== true) {
            return redirect()->route('login')
                ->with('error', 'Your Google email address is not verified. Please verify it with Google or use another sign-in method.');
        }

        $email = Str::lower($providerEmail);

        $user = User::where('google_id', $googleUser->getId())->first();

        if (! $user) {
            $user = User::where('email', $email)->first();

            if ($user) {
                /**
                 * The unverified account may have been made by someone else.
                 * Google proved who owns the address, so remove every
                 * credential its creator set up.
                 */
                if (! $user->hasVerifiedEmail()) {
                    $revokeAccess->handle($user);
                }

                $user->update([
                    'google_id' => $googleUser->getId(),
                    'email_verified_at' => $user->email_verified_at ?? now(),
                ]);
            }
        }

        if (! $user) {
            $user = $registration->register(function () use ($googleUser, $email, $personalSpace): User {
                $user = User::create([
                    'name' => Str::substr($googleUser->getName() ?? str($email)->before('@')->value(), 0, 255),
                    'email' => $email,
                    'google_id' => $googleUser->getId(),
                    'email_verified_at' => now(),
                    'onboarded_at' => now(),
                ]);

                $personalSpace->handle($user);

                return $user;
            });

            if ($user === null) {
                return redirect()->route('login')->with('error', Registration::CLOSED_MESSAGE);
            }

            Auth::login($user);

            session()->regenerate();

            $recordSignup->handle($request, $user, 'google');

            return redirect()->route('paywall');
        }

        Auth::login($user);

        session()->regenerate();

        /**
         * A returning user may have come from an OAuth consent screen, so send
         * them back to it.
         */
        return redirect()->intended('/dashboard');
    }

    private function unfinished(): RedirectResponse
    {
        return redirect()->route('login')
            ->with('error', 'Your Google sign-in did not finish. Please try again.');
    }
}
