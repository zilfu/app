<?php

namespace App\Http\Controllers\OAuth;

use App\Exceptions\OAuthConnectRefusedException;
use App\Http\Controllers\Controller;
use App\Mail\Workspace\ConnectLinkUsedMail;
use App\Models\Account;
use App\Models\ConnectLink;
use App\Models\Space;
use App\Services\AccountQuota;
use App\Services\OAuth\ConnectContext;
use App\Services\OAuth\OAuthManager;
use App\Services\OAuth\OAuthState;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;
use Symfony\Component\HttpFoundation\Response;

/**
 * Lets an agency's client connect their own accounts to a space, without a
 * Zilfu login.
 *
 * This only starts the connection. OAuthController handles the rest.
 */
class ConnectLinkController extends Controller
{
    /**
     * Create the space's link, replacing the previous one.
     */
    public function store(Request $request, Space $space, AccountQuota $quota): JsonResponse
    {
        Gate::authorize('manageAccounts', $space);

        if (! $quota->allowsConnectLinks($space->user)) {
            return response()->json(['message' => 'Client links are available on paid plans.'], 403);
        }

        [$link, $raw] = ConnectLink::mint($space, $request->user());

        return response()->json([
            'id' => $link->id,
            'url' => route('connect.show', $raw),
            'expires_at' => $link->expires_at->toIso8601String(),
        ], 201);
    }

    public function destroy(Space $space, ConnectLink $connectLink): JsonResponse
    {
        Gate::authorize('manageAccounts', $space);

        abort_unless($connectLink->space_id === $space->id, 404);

        $connectLink->revoke();

        return response()->json(null, 204);
    }

    /**
     * Show the client's page. An invalid token looks the same as a revoked one.
     */
    public function show(Request $request, string $token, OAuthManager $manager): Response
    {
        $link = ConnectLink::findByRawToken($token)?->load(['space.user', 'space.organization', 'creator']);
        $connected = $this->presentAccounts($request->session()->get('connect_accounts', []));

        if (! $link || ! $link->isUsable()) {
            /**
             * The connection succeeded and the link expired in the meantime, so
             * show the result.
             */
            $hasResult = $request->session()->has('connect_success') || $request->session()->has('connect_error');

            return $this->page($request, [
                'status' => $hasResult ? 'done' : 'invalid',
                'connected' => $connected,
            ]);
        }

        return $this->page($request, [
            'status' => 'valid',
            'token' => $token,
            'organization_name' => $link->space->organization?->name ?? $link->space->name,
            'inviter_name' => $link->creator->name,
            'expires_at' => $link->expires_at->toIso8601String(),
            'socials' => $manager->enabled($link->space->user),
            'connected' => $connected,
        ]);
    }

    /**
     * Where a client lands when the connection can't be matched to a link.
     */
    public function done(Request $request): Response
    {
        return $this->page($request, [
            'status' => 'done',
            'connected' => $this->presentAccounts($request->session()->get('connect_accounts', [])),
        ]);
    }

    /**
     * Get the accounts a client just connected. The ids only come from this
     * server's own flash.
     *
     * @return list<array{name: string, handle: string, social: string, avatar: string|null}>
     */
    private function presentAccounts(mixed $ids): array
    {
        if (! is_array($ids) || $ids === []) {
            return [];
        }

        return Account::query()
            ->whereIn('id', $ids)
            ->get()
            ->map(fn (Account $account): array => [
                'name' => $account->display_name,
                'handle' => $account->handler,
                'social' => $account->social,
                'avatar' => $account->avatar,
            ])
            ->values()
            ->all();
    }

    /**
     * Start the connection for a client. The same rules as for a member apply,
     * with the owner's quota.
     */
    public function redirect(Request $request, string $token, string $social, OAuthManager $manager, AccountQuota $quota): RedirectResponse
    {
        $link = ConnectLink::findByRawToken($token)?->load('space.user');

        if (! $link || ! $link->isUsable()) {
            return redirect()->route('connect.show', $token);
        }

        if (! $manager->isEnabled($social, $link->space->user)) {
            $this->recordFailure($social, 'not_enabled');

            return redirect()->route('connect.show', $token)
                ->with('connect_error', 'That platform is not available on this link.');
        }

        /**
         * With an account on the platform already, the client may be sharing
         * that one again, which takes no slot. The callback decides once it
         * knows.
         */
        $hasAccountOnPlatform = $link->space->accounts()->where('social', $social)->exists();

        if (! $hasAccountOnPlatform && $quota->requiresUpgradeToConnect($link->space->user)) {
            $this->recordFailure($social, 'quota_exceeded');

            return redirect()->route('connect.show', $token)
                ->with('connect_error', self::fullMessage($link->space));
        }

        $state = OAuthState::encodeForLink($social, $link->space_id, $link->id);

        try {
            return redirect()->away($manager->driver($social)->getAuthUrl($state));
        } catch (OAuthConnectRefusedException $e) {
            $this->recordFailure($social, 'driver_refused');

            return redirect()->route('connect.show', $token)->with('connect_error', $e->getMessage());
        }
    }

    /**
     * Get what a client is told when the plan is full. They can't upgrade, only
     * pass it on.
     */
    public static function fullMessage(Space $space): string
    {
        $who = $space->organization?->name ?? $space->name;

        return "{$who} has no room for more accounts right now. Let them know, and try again once they have made space.";
    }

    /**
     * Email the member who created the link, once per connection.
     *
     * @param  list<Account>  $accounts
     */
    public static function notifyUse(ConnectContext $context, array $accounts): void
    {
        if (! $context->isGuest() || $accounts === []) {
            return;
        }

        $link = $context->link;

        /**
         * A queue outage must not turn a finished connection into an error
         * page.
         */
        try {
            Mail::to($link->creator)->queue(new ConnectLinkUsedMail($link->space, $accounts));
        } catch (\Throwable $e) {
            report($e);
        }
    }

    /**
     * Prepare a page for clients: no indexing, referrer, telemetry or support
     * chat.
     *
     * The URL is a credential, so Sentry hides the token in both the browser
     * (app.tsx) and the server (SentryFingerprint).
     */
    public static function protect(InertiaResponse $page, Request $request): Response
    {
        return $page->withViewData('clientPage', true)
            ->toResponse($request)
            ->withHeaders([
                'Referrer-Policy' => 'no-referrer',
                'X-Robots-Tag' => 'noindex, nofollow',
            ]);
    }

    /**
     * @param  array<string, mixed>  $props
     */
    private function page(Request $request, array $props): Response
    {
        return self::protect(Inertia::render('connect/show', [
            'status' => 'invalid',
            'token' => null,
            'organization_name' => null,
            'inviter_name' => null,
            'expires_at' => null,
            'socials' => [],
            'connected' => [],
            ...$props,
            'connect_success' => $request->session()->get('connect_success'),
            'connect_error' => $request->session()->get('connect_error'),
        ]), $request);
    }

    private function recordFailure(string $social, string $reason): void
    {
        Log::warning('OAuth connect failed', [
            'social' => $social,
            'step' => 'link_redirect',
            'reason' => $reason,
        ]);
    }
}
