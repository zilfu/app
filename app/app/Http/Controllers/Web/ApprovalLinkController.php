<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Models\ApprovalLink;
use App\Models\Space;
use App\Services\AccountQuota;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

/**
 * The link an owner or manager gives to a client.
 */
class ApprovalLinkController extends Controller
{
    /**
     * Create the space's link, replacing the previous one.
     */
    public function store(Request $request, Space $space, AccountQuota $quota): RedirectResponse
    {
        Gate::authorize('manageSettings', $space);

        abort_unless($quota->allowsConnectLinks($space->user), 403, 'Approval links are available on paid plans.');

        ApprovalLink::mint($space, $request->user());

        return redirect()->back();
    }

    public function destroy(Space $space): RedirectResponse
    {
        Gate::authorize('manageSettings', $space);

        ApprovalLink::revokeFor($space);

        return redirect()->back()->with('success', 'Approval link turned off.');
    }
}
