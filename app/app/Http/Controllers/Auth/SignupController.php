<?php

namespace App\Http\Controllers\Auth;

use App\Actions\EnsurePersonalSpace;
use App\Actions\RecordSignup;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\SignupRequest;
use App\Models\User;
use App\Services\Registration;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;

class SignupController extends Controller
{
    public function __invoke(SignupRequest $request, RecordSignup $recordSignup, EnsurePersonalSpace $personalSpace, Registration $registration): RedirectResponse
    {
        $user = $registration->register(function () use ($request, $personalSpace): User {
            $user = User::create([
                'name' => $request->validated('name'),
                'email' => $request->validated('email'),
                'password' => $request->validated('password'),
                'onboarded_at' => now(),
            ]);

            $personalSpace->handle($user);

            return $user;
        });

        if ($user === null) {
            return redirect()->route('login')->with('error', Registration::CLOSED_MESSAGE);
        }

        Auth::login($user);

        $request->session()->regenerate();

        $recordSignup->handle($request, $user, 'email');

        return redirect()->route('paywall');
    }
}
