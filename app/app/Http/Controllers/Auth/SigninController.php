<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\SigninRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

class SigninController extends Controller
{
    public function __invoke(SigninRequest $request): RedirectResponse
    {
        if (! Auth::attempt($request->validated())) {
            throw ValidationException::withMessages([
                'email' => __('auth.failed'),
            ]);
        }

        $request->session()->regenerate();

        /**
         * The user may have come from an OAuth consent screen, such as when
         * adding Zilfu to Claude, and must return to it.
         */
        return redirect()->intended(route('dashboard'));
    }
}
