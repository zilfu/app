<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Requests\Reports\SharedReportRequest;
use App\Models\SharedReport;
use App\Models\Space;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

/**
 * Creates, rotates and deletes shared report links.
 *
 * The analytics page lists them, so every action redirects back there.
 */
class SharedReportController extends Controller
{
    public function store(SharedReportRequest $request): RedirectResponse
    {
        $space = $this->space($request);
        Gate::authorize('create', [SharedReport::class, $space]);

        $space->sharedReports()->create($request->payload());

        return redirect()->back()->with('success', 'Report link created.');
    }

    public function update(SharedReportRequest $request, SharedReport $sharedReport): RedirectResponse
    {
        Gate::authorize('update', $sharedReport);

        $sharedReport->update($request->payload());

        return redirect()->back()->with('success', 'Report updated.');
    }

    /**
     * Give the report a new link, so the old one stops working for everyone who
     * has it.
     */
    public function rotate(Request $request, SharedReport $sharedReport): RedirectResponse
    {
        Gate::authorize('update', $sharedReport);

        $sharedReport->update(['token' => SharedReport::freshToken()]);

        return redirect()->back()->with('success', 'A new link was generated. The old one no longer works.');
    }

    public function destroy(Request $request, SharedReport $sharedReport): RedirectResponse
    {
        Gate::authorize('delete', $sharedReport);

        $sharedReport->delete();

        return redirect()->back()->with('success', 'Report link deleted.');
    }

    /**
     * Get the current space, or fail with a 403 when the user has none.
     */
    private function space(Request $request): Space
    {
        $space = $request->attributes->get('space');

        abort_unless($space instanceof Space, 403);

        return $space;
    }
}
