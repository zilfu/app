<?php

namespace App\Http\Controllers\Web;

use App\Actions\CaptureProductEvent;
use App\Enums\Plan;
use App\Http\Controllers\Controller;
use App\Http\Requests\Billing\StartPaywallCheckoutRequest;
use App\Models\User;
use App\Services\AccountQuota;
use App\Services\FreeTrial;
use App\Services\SubscriptionCheckout;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Inertia\Inertia;
use Stripe\Exception\ApiErrorException;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;
use Throwable;

/**
 * Leads people without a plan to one, through dialogs in the app.
 *
 * GET /paywall only redirects into the app, where HandleInertiaRequests picks
 * the dialog: the trial offer for a new owner, or the plan picker for anyone
 * else.
 *
 * Payment runs on Stripe Checkout with `ui_mode: custom`, and returns to
 * CheckoutCompleteController.
 */
class PaywallController extends Controller
{
    public function show(Request $request, AccountQuota $quota, FreeTrial $trial): RedirectResponse
    {
        // Sign-ups come through here, so pass their messages and events on to
        // the next page.
        $request->session()->reflash();

        $user = $request->user();
        $upgrading = $user->subscription('default')?->onTrial() ?? false;

        /**
         * An account created from an OAuth consent screen returns there once it
         * has a plan.
         */
        if ($quota->mayUseApp($user) && ! $upgrading) {
            return redirect()->intended(route('dashboard'));
        }

        if ($trial->mustVerifyForTrial($user)) {
            $this->sendVerificationOnce($user);

            return redirect()->route('verification.notice');
        }

        /**
         * Keep the intended URL for when a plan is in place. `upgrade` opens
         * the plan picker, and the other dialogs ignore it.
         */
        $requested = Plan::tryFrom((string) $request->query('plan'));

        return redirect()->route('dashboard', ['upgrade' => $requested?->isPaid() ? $requested->value : 'pro']);
    }

    /**
     * Start the free trial, then continue to where the user was headed.
     *
     * Uses a full page load, because that can be a page outside the app, such
     * as an OAuth consent screen. The browser's timezone is saved for new
     * workspaces.
     */
    public function trial(Request $request, AccountQuota $quota, FreeTrial $trial, CaptureProductEvent $events): SymfonyResponse
    {
        $user = $request->user();

        if ($quota->mayUseApp($user)) {
            return $this->onward();
        }

        if (! $trial->offerable($user)) {
            return redirect()->route('paywall');
        }

        $user->currentOrganization()->adoptDetectedTimezone(
            is_string($request->input('timezone')) ? $request->input('timezone') : null,
        );

        try {
            $started = $trial->start($user);
        } catch (ApiErrorException $e) {
            report($e);

            return back()->with('error', "We couldn't start your trial just now. Please try again in a moment.");
        }

        if ($started) {
            $events->handle($request, 'trial_started', ['days' => FreeTrial::DAYS]);
        }

        return $this->onward();
    }

    private function onward(): SymfonyResponse
    {
        return Inertia::location(redirect()->intended(route('dashboard'))->getTargetUrl());
    }

    /**
     * Open a Checkout Session for the chosen plan and return its client secret.
     *
     * A session's price is fixed, so every plan switch opens a new one.
     */
    public function session(StartPaywallCheckoutRequest $request, SubscriptionCheckout $checkouts): JsonResponse
    {
        $user = $request->user();

        $user->currentOrganization()->adoptDetectedTimezone($request->validated('timezone'));

        $checkout = $checkouts->start($user, Plan::from($request->validated('plan')), [
            'ui_mode' => 'custom',
            'return_url' => route('subscription.complete').'?source=paywall&session_id={CHECKOUT_SESSION_ID}',
        ]);

        return response()->json([
            'client_secret' => $checkout->asStripeCheckoutSession()->client_secret,
        ]);
    }

    /**
     * Email the confirmation code and link the first time an owner is asked to
     * confirm.
     *
     * Limited to once per hour, so a reload doesn't send another.
     */
    private function sendVerificationOnce(User $user): void
    {
        $key = "email-verification-sent:{$user->id}";

        if (! Cache::add($key, true, now()->addHour())) {
            return;
        }

        /**
         * This only catches a failure to queue the email, which the next visit
         * tries again.
         */
        try {
            $user->sendEmailVerificationNotification();
        } catch (Throwable $e) {
            Cache::forget($key);

            throw $e;
        }
    }
}
