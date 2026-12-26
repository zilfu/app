<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Services\ConnectedAssistants;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class ConnectedAssistantController extends Controller
{
    /**
     * Another person's client matches none of this user's tokens, so there is
     * nothing to refuse.
     */
    public function destroy(Request $request, ConnectedAssistants $assistants, string $client): RedirectResponse
    {
        $assistants->disconnect($request->user(), $client);

        return back()->with('success', 'Disconnected. It can no longer use your account.');
    }
}
