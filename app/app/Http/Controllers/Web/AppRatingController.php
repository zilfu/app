<?php

namespace App\Http\Controllers\Web;

use App\Actions\CaptureProductEvent;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class AppRatingController extends Controller
{
    /** Keep how many stars someone gives Zilfu. They can change their mind, so the last one stands. */
    public function __invoke(Request $request, CaptureProductEvent $events): RedirectResponse
    {
        $stars = $request->validate([
            'stars' => ['required', 'integer', 'between:1,5'],
        ])['stars'];

        $request->user()->rateApp($stars);
        $events->handle($request, 'app_rated', ['stars' => $stars]);

        return back(fallback: route('dashboard'));
    }
}
