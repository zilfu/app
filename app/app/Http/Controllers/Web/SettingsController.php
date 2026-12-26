<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Resources\AccountResource;
use App\Http\Resources\SlotResource;
use App\Http\Resources\WebhookResource;
use App\Models\ConnectLink;
use App\Models\Space;
use App\Services\AccountQuota;
use App\Services\Posts\FreeSlots;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The current workspace's settings, one page per section.
 *
 * A section the user can't open redirects to the list, because they may just
 * have switched to a workspace where they have fewer permissions.
 */
class SettingsController extends Controller
{
    /**
     * Show the list of sections, which is the whole page on a phone.
     */
    public function index(Request $request): Response
    {
        $space = $this->space($request);
        $canManageSettings = $space !== null && Gate::allows('manageSettings', $space);

        return Inertia::render('settings/index', [
            'slot_count' => $canManageSettings ? $space->slots()->count() : null,
            'webhook_count' => $canManageSettings ? $space->webhooks()->where('is_active', true)->count() : null,
        ]);
    }

    /**
     * Show the accounts, where every connection lands.
     */
    public function accounts(Request $request): Response|RedirectResponse
    {
        $space = $this->space($request);

        if ($space === null || ! Gate::allows('manageAccounts', $space)) {
            return $this->backToList($request);
        }

        $activeLink = ConnectLink::query()
            ->where('space_id', $space->id)
            ->live()
            ->latest('id')
            ->first();

        return Inertia::render('settings/accounts', [
            'space' => $space->only('id', 'name'),
            'accounts' => AccountResource::collection($space->accounts),
            /**
             * Marks the accounts only the client can reconnect. Kept out of
             * AccountResource, which is the public API's shape.
             */
            'client_account_ids' => $space->accounts
                ->whereNotNull('client_connected_at')
                ->pluck('id')
                ->values()
                ->all(),
            'connect_links' => [
                'available' => app(AccountQuota::class)->allowsConnectLinks($space->user),
                /**
                 * The plan belongs to the owner, so only they can upgrade.
                 */
                'can_upgrade' => $space->isOwnedBy($request->user()),
                /**
                 * A link whose creator lost access no longer works, so it
                 * doesn't count as active.
                 */
                'active' => $activeLink?->isUsable() ? [
                    'id' => $activeLink->id,
                    'url' => $activeLink->url(),
                    'expires_at' => $activeLink->expires_at->toIso8601String(),
                ] : null,
            ],
        ]);
    }

    public function postingTimes(Request $request, FreeSlots $freeSlots): Response|RedirectResponse
    {
        $space = $this->space($request);

        if ($space === null || ! Gate::allows('manageSettings', $space)) {
            return $this->backToList($request);
        }

        return Inertia::render('settings/posting-times', [
            'space' => $space->only('id', 'name', 'timezone'),
            'slots' => SlotResource::collection(
                $space->slots()->orderBy('day_of_week')->orderBy('time')->get()
            ),
            'availableSlots' => $freeSlots->upcoming($space),
        ]);
    }

    public function webhooks(Request $request): Response|RedirectResponse
    {
        $space = $this->space($request);

        if ($space === null || ! Gate::allows('manageSettings', $space)) {
            return $this->backToList($request);
        }

        return Inertia::render('settings/webhooks', [
            'space' => $space->only('id', 'name'),
            'webhooks' => WebhookResource::collection($space->webhooks),
        ]);
    }

    private function space(Request $request): ?Space
    {
        return $request->attributes->get('space');
    }

    /**
     * The flash may explain a failed connection.
     */
    private function backToList(Request $request): RedirectResponse
    {
        $request->session()->reflash();

        return redirect()->route('settings.index');
    }
}
