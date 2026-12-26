<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Models\Organization;
use Illuminate\Contracts\View\View;
use Illuminate\Http\Request;

/**
 * Turns off the weekly digest from the link in its email.
 *
 * The signed URL is the only proof of who is asking. Opening it only shows a
 * button, because mail scanners follow every link.
 */
class WeeklyDigestUnsubscribeController extends Controller
{
    public function show(Request $request, Organization $organization): View
    {
        return view('digest.unsubscribe', [
            'organization' => $organization->name,
            'action' => $request->fullUrl(),
            'done' => ! $organization->weekly_digest_enabled,
        ]);
    }

    public function store(Organization $organization): View
    {
        $organization->forceFill(['weekly_digest_enabled' => false])->save();

        return view('digest.unsubscribe', [
            'organization' => $organization->name,
            'action' => null,
            'done' => true,
        ]);
    }
}
