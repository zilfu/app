<?php

namespace App\Http\Controllers\Api;

use App\Enums\WebhookEvent;
use App\Http\Controllers\Controller;
use App\Http\Requests\Accounts\UpdateAccountRequest;
use App\Http\Resources\AccountResource;
use App\Jobs\RevokeYouTubeAccess;
use App\Models\Account;
use App\Models\Space;
use App\Models\User;
use App\Services\AccountQuota;
use App\Services\Comments\UnsubscribeCommentWebhooks;
use App\Services\Publishing\PinterestBoards;
use App\Services\WebhookDispatcher;
use App\Traits\RespondsToInertia;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class AccountController extends Controller
{
    use RespondsToInertia;

    /**
     * List accounts.
     */
    public function index(Space $space): AnonymousResourceCollection
    {
        Gate::authorize('view', $space);

        return AccountResource::collection($space->accounts);
    }

    /**
     * List Pinterest boards.
     */
    public function boards(Space $space, Account $account, PinterestBoards $boards): JsonResponse
    {
        Gate::authorize('editPosts', $space);

        $account = $space->accounts()->findOrFail($account->id);

        return response()->json(['data' => $boards->for($account)]);
    }

    /**
     * Activate or deactivate an account.
     *
     * Deactivating parks the account: it stops publishing and disappears from
     * the composer and the bio page, while the connection itself, its posts and
     * its analytics stay intact. Activating one again is refused when your plan
     * has no free slot left, since a parked account still occupies one.
     */
    public function update(UpdateAccountRequest $request, Space $space, Account $account, AccountQuota $quota): AccountResource|RedirectResponse|JsonResponse
    {
        // Judged by the account's own space, not the one in the URL, so nobody
        // can reach another space's accounts.
        Gate::authorize('update', $account);

        $activate = $request->boolean('is_active');

        /**
         * Lock the owner, so two requests can't both take the last free slot.
         */
        $message = DB::transaction(function () use ($account, $activate, $quota): ?string {
            // Only switching an account on needs a slot, not repeating `true`
            // for an active one.
            if ($activate && ! $account->is_active) {
                $owner = $account->space->user;
                User::whereKey($owner->getKey())->lockForUpdate()->first();

                $max = $quota->maxConnectableAccounts($owner);

                // Count active accounts only. AccountQuota also counts the
                // parked ones, which would keep a full plan from switching any
                // back on.
                if ($max !== null && $owner->accounts()->where('accounts.is_active', true)->count() >= $max) {
                    $accounts = $max === 1 ? 'account' : 'accounts';

                    return "Your plan covers {$max} active {$accounts}. Deactivate another one first, or upgrade your plan.";
                }
            }

            // Clearing `quota_parked_at` marks this as the user's own choice,
            // so AccountParker won't undo it.
            $account->forceFill($activate
                ? ['is_active' => true, 'quota_parked_at' => null]
                : ['is_active' => false])->save();

            return null;
        });

        if ($message !== null) {
            return $this->inertiaOr(
                $request,
                fn () => redirect()->back()->with('error', $message),
                fn () => response()->json(['message' => $message], 422),
            );
        }

        return $this->inertiaOr(
            $request,
            fn () => redirect()->back(),
            fn () => new AccountResource($account),
        );
    }

    /**
     * Disconnect an account.
     */
    public function destroy(Request $request, Space $space, Account $account): Response|RedirectResponse
    {
        Gate::authorize('delete', $account);

        $payload = [
            'account_id' => $account->id,
            'social' => $account->social,
            'display_name' => $account->display_name,
        ];

        $account->delete();

        app(UnsubscribeCommentWebhooks::class)->handle($account);

        RevokeYouTubeAccess::dispatchForDeleted(collect([$account]));

        app(WebhookDispatcher::class)->dispatch(WebhookEvent::AccountDisconnected, $space, $payload);

        return $this->inertiaOr(
            $request,
            fn () => redirect()->back(),
            fn () => response()->noContent(),
        );
    }
}
