<?php

namespace App\Http\Controllers\OAuth;

use App\Actions\ImportOAuthPages;
use App\Enums\SpacePermission;
use App\Http\Controllers\Controller;
use App\Models\Account;
use App\Models\ConnectLink;
use App\Models\Space;
use App\Services\AccountQuota;
use App\Services\OAuth\ConnectContext;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

class AccountImportController extends Controller
{
    public function show(Request $request, string $token, AccountQuota $quota): Response|SymfonyResponse
    {
        if ($finished = $this->finishedImport($token)) {
            return $finished;
        }

        $payload = Cache::get("oauth_import:{$token}");
        $context = $this->resolveContext($payload, $request);

        if ($context instanceof RedirectResponse) {
            return $context;
        }

        $space = $context->space;

        $pageSids = collect($payload['pages'])->pluck('id')->all();

        /**
         * Limited to the pages on screen, so a client can't see which others
         * the space holds.
         */
        $alreadyImportedSids = $space->accounts()
            ->where('social', $payload['social'])
            ->whereIn('sid', $pageSids)
            ->whereNull('disconnected_at')
            ->pluck('sid')
            ->all();
        $unavailableSids = Account::sidsConnectedElsewhere($pageSids, $payload['social'], $space->id);

        $page = Inertia::render($context->isGuest() ? 'connect/import' : 'accounts/import', [
            'social' => $payload['social'],
            'token' => $token,
            // The client doesn't need to know the space.
            'space' => $context->isGuest() ? null : $space->only('id', 'name'),
            'organization_name' => $space->organization?->name ?? $space->name,
            'pages' => collect($payload['pages'])->map(fn (array $page) => [
                'sid' => $page['id'],
                'name' => $page['name'],
                'picture' => $page['picture'] ?? null,
                'missing_scopes' => $this->scopeLabels($page['missing_scopes'] ?? []),
            ])->values()->all(),
            'already_imported_sids' => $alreadyImportedSids,
            'unavailable_sids' => $unavailableSids,
            'existing_sids' => $this->existingSids($space, $payload['social'], $pageSids),
            /**
             * The agency's quota is hidden from the client. store() still
             * refuses a selection that doesn't fit.
             */
            'remaining_quota' => $context->isGuest() ? null : $quota->remainingConnectableAccounts($space->user),
            'connect_error' => $request->session()->get('connect_error'),
        ]);

        /**
         * The import token in this URL is a credential for the client.
         */
        return $context->isGuest() ? ConnectLinkController::protect($page, $request) : $page;
    }

    public function store(Request $request, string $token, ImportOAuthPages $importer, AccountQuota $quota): RedirectResponse
    {
        if ($finished = $this->finishedImport($token)) {
            return $finished;
        }

        $payload = Cache::get("oauth_import:{$token}");
        $context = $this->resolveContext($payload, $request);

        if ($context instanceof RedirectResponse) {
            return $context;
        }

        $space = $context->space;

        $request->validate([
            'selected_sids' => ['array'],
            'selected_sids.*' => ['string'],
        ]);

        $social = $payload['social'];
        $pageSids = collect($payload['pages'])->pluck('id')->all();
        $selected = array_values(array_intersect((array) $request->input('selected_sids', []), $pageSids));

        $newSids = array_diff(
            $selected,
            $this->existingSids($space, $social, $selected),
            Account::sidsConnectedElsewhere($selected, $social, $space->id),
        );

        $remaining = $quota->remainingConnectableAccounts($space->user);

        if ($remaining !== null && count($newSids) > $remaining && $context->isGuest()) {
            $this->recordImportFailure($social, 'quota_exceeded');

            return redirect()->route('oauth.import.show', $token)
                ->with('connect_error', ConnectLinkController::fullMessage($space));
        }

        if ($remaining !== null && count($newSids) > $remaining) {
            $slots = str('slot')->plural($remaining);

            /**
             * The owner can upgrade, while a member can only ask them to.
             */
            $isOwnerActing = $space->isOwnedBy($context->member);

            $message = match (true) {
                ! $isOwnerActing && $remaining === 0 => "The workspace owner's plan is at its account limit. Ask them to upgrade to connect more.",
                ! $isOwnerActing => "The workspace owner's plan has {$remaining} account {$slots} left. Deselect some, or ask them to upgrade.",
                $remaining === 0 => 'Your plan is at its account limit. Upgrade to connect more.',
                default => "Your plan has {$remaining} account {$slots} left. Deselect some or upgrade.",
            };

            $this->recordImportFailure($social, 'quota_exceeded');

            return redirect()->route('oauth.import.show', $token)->with('oauth_error', $message);
        }

        /**
         * Claim the import first, so a double tap doesn't run it twice.
         */
        if (! Cache::add("oauth_import_claimed:{$token}", true, now()->addMinutes(10))) {
            return $context->landing();
        }

        try {
            $imported = $importer->handle($request, $context, $social, $payload['pages'], $selected);
        } catch (\Throwable $e) {
            // Nothing was imported, so allow another try.
            Cache::forget("oauth_import_claimed:{$token}");

            throw $e;
        }

        /**
         * Every selected page was connected elsewhere in the meantime, so let
         * the user choose again.
         */
        if ($imported === [] && $selected !== []) {
            Cache::forget("oauth_import_claimed:{$token}");
            $this->recordImportFailure($social, 'nothing_imported');

            $message = 'Those accounts are already connected to another workspace. Choose others, or disconnect them there first.';

            return redirect()->route('oauth.import.show', $token)
                ->with($context->isGuest() ? 'connect_error' : 'oauth_error', $message);
        }

        $response = $context->succeed('Accounts imported.', $payload['redirect_to'] ?? null, $imported);

        /**
         * Remember where the import ended, so a repeated request goes there
         * too. For a client only the link's id is kept, because its token is a
         * credential.
         */
        Cache::put("oauth_import_claimed:{$token}", $context->isGuest()
            ? ['link_id' => $context->link->id]
            : ['url' => $response->getTargetUrl()], now()->addMinutes(10));
        Cache::forget("oauth_import:{$token}");

        // Sent last, so an email failure can't undo the import.
        ConnectLinkController::notifyUse($context, $imported);

        return $response;
    }

    /**
     * Get where a finished import ended, for a repeated request.
     */
    private function finishedImport(string $token): ?RedirectResponse
    {
        if (Cache::has("oauth_import:{$token}")) {
            return null;
        }

        $claim = Cache::get("oauth_import_claimed:{$token}");

        if (isset($claim['url']) && is_string($claim['url'])) {
            return redirect()->to($claim['url']);
        }

        if (isset($claim['link_id'])) {
            $link = ConnectLink::find($claim['link_id']);

            return $link ? ConnectContext::link($link)->landing() : redirect()->route('connect.done');
        }

        return null;
    }

    /**
     * Logged like the connection failures in OAuthController.
     */
    private function recordImportFailure(?string $social, string $reason): void
    {
        Log::warning('OAuth connect failed', [
            'social' => $social,
            'step' => 'import',
            'reason' => $reason,
        ]);
    }

    /**
     * Name the permissions a page didn't grant, so the user is warned before
     * adding it.
     *
     * @param  array<int, string>  $scopes
     * @return list<string>
     */
    private function scopeLabels(array $scopes): array
    {
        /** @var array<string, string> $labels */
        $labels = config('oauth.scope_labels', []);

        return collect($scopes)
            ->map(fn (string $scope): string => $labels[$scope] ?? $scope)
            ->unique()
            ->values()
            ->all();
    }

    /**
     * Get the ids of the accounts that already take a slot, so importing them
     * again costs nothing.
     *
     * @param  array<int, string>  $sids
     * @return array<int, string>
     */
    private function existingSids(Space $space, string $social, array $sids): array
    {
        return $space->accounts()
            ->where('social', $social)
            ->whereIn('sid', $sids)
            ->pluck('sid')
            ->all();
    }

    /**
     * Determine who may finish the cached import, checked on every request
     * because access can change in between.
     *
     * A member's import belongs to their session. A client's only needs the
     * token in the URL, because the provider may return them to another
     * browser.
     *
     * @param  mixed  $payload
     */
    private function resolveContext($payload, Request $request): ConnectContext|RedirectResponse
    {
        if (! is_array($payload)) {
            $this->recordImportFailure(null, 'session_expired');

            /**
             * Nothing is cached, so take a signed-in visitor for a member and
             * anyone else for a client.
             */
            return $request->user() !== null
                ? redirect()->route('settings.accounts')->with('oauth_error', 'Import session expired.')
                : redirect()->route('connect.done')
                    ->with('connect_error', 'This page has expired. Open your link again to retry.');
        }

        if (isset($payload['link_id'])) {
            $link = ConnectLink::with(['space.user', 'creator'])->find($payload['link_id']);

            if (! $link || $link->space_id !== $payload['space_id'] || ! $link->isUsable()) {
                $this->recordImportFailure($payload['social'], 'link_unusable');

                return redirect()->route('connect.done')
                    ->with('connect_error', 'This link has expired. Ask for a new one.');
            }

            return ConnectContext::link($link);
        }

        $user = $request->user();

        if (! $user) {
            return redirect()->guest(route('login'));
        }

        if (($payload['user_id'] ?? null) !== $user->id) {
            $this->recordImportFailure(null, 'session_expired');

            return redirect()->route('settings.accounts')->with('oauth_error', 'Import session expired.');
        }

        $space = Space::find($payload['space_id']);

        if ($space === null || ! $space->hasPermission($user, SpacePermission::ManageAccounts)) {
            $this->recordImportFailure($payload['social'], 'space_not_found');

            return redirect()->route('settings.accounts')->with('oauth_error', 'Space not found.');
        }

        return ConnectContext::member($space, $user);
    }
}
