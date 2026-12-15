<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Models\Organization;
use Illuminate\Contracts\View\View;
use Illuminate\Http\Request;

/**
 * The "Turn off the weekly digest" link in the digest email.
 *
 * Reached without signing in, so the signed URL is the only proof of who is
 * asking. Opening the link shows a button rather than switching the digest
 * off: mail scanners follow every link in a message, and one of them must not
 * be able to unsubscribe an organization. The mail client's own unsubscribe
 * button posts straight to the same address.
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
