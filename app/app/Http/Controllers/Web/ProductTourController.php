<?php

namespace App\Http\Controllers\Web;

use App\Actions\CaptureProductEvent;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class ProductTourController extends Controller
{
    /**
     * Close the tour for good, whether finished or skipped. Replays from the
     * user menu don't reach this.
     */
    public function __invoke(Request $request, CaptureProductEvent $events): RedirectResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'completed' => ['required', 'boolean'],
            'step' => ['required', 'integer', 'min:1', 'max:20'],
            'steps' => ['required', 'integer', 'min:1', 'max:20'],
        ]);

        if ($user->needsProductTour()) {
            $events->handle($request, $validated['completed'] ? 'product_tour_completed' : 'product_tour_skipped', [
                'step' => $validated['step'],
                'steps' => $validated['steps'],
            ]);

            $user->markProductTourSeen();
        }

        return back(fallback: route('dashboard'));
    }
}
