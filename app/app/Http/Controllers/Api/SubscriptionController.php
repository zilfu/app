<?php

namespace App\Http\Controllers\Api;

use App\Enums\Plan;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\AccountQuota;
use App\Services\FreeTrial;
use App\Services\PlanSwapper;
use App\Services\PostQuota;
use App\Services\SubscriptionCheckout;
use Dedoc\Scramble\Attributes\ExcludeRouteFromDocs;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use InvalidArgumentException;
use Stripe\Exception\CardException;

class SubscriptionController extends Controller
{
    /**
     * Get subscription details.
     *
     * Returns the user's current plan, account usage, plan catalog, billing
     * state and trial status.
     */
    public function show(Request $request, AccountQuota $quota, PostQuota $postQuota): JsonResponse
    {
        return response()->json($this->payload($request->user(), $quota, $postQuota));
    }

    /**
     * Build the subscription payload shared by the API and the pages.
     *
     * `past_due` only covers a payment that Stripe is still retrying, during
     * which the plan keeps working. It leaves out `incomplete` and `unpaid`,
     * where the plan is already gone.
     *
     * @return array<string, mixed>
     */
    public function payload(User $user, AccountQuota $quota, PostQuota $postQuota): array
    {
        $subscription = $user->subscription();
        $plan = $quota->currentPlan($user);
        $accountsUsed = $quota->accountsUsed($user);

        return [
            'subscribed' => $user->onPaidPlan(),
            'is_gifted' => $user->hasGiftedPlan(),
            'plan' => $plan->value,
            'plans' => Plan::catalog(),
            'on_grace_period' => $subscription?->onGracePeriod() ?? false,
            'ends_at' => $subscription?->ends_at,
            'accounts_used' => $accountsUsed,
            'max_connectable_accounts' => $quota->maxConnectableAccounts($user),
            'posts_used_this_month' => $postQuota->postsUsedThisMonth($user),
            'monthly_post_limit' => $postQuota->monthlyLimit($user),
            'on_trial' => $subscription?->onTrial() ?? false,
            'trial_ends_at' => $subscription?->trial_ends_at,
            /** A trial with a card on file converts by itself when it ends. */
            'has_payment_method' => $user->hasDefaultPaymentMethod(),
            /**
             * @deprecated Kept for API and SDK clients typed against them.
             * Checkout no longer carries a trial, so nobody is eligible there;
             * the free week starts from the paywall and `trial_days` is its
             * length.
             */
            'trial_eligible' => false,
            'trial_days' => FreeTrial::DAYS,
            'past_due' => $subscription?->pastDue() ?? false,
        ];
    }

    #[ExcludeRouteFromDocs]
    public function checkout(Request $request, SubscriptionCheckout $checkouts): JsonResponse
    {
        $validated = $request->validate([
            'plan' => ['required', Rule::in(['pro', 'growth', 'business', 'scale'])],
        ]);

        /**
         * Added after route(), which would encode the braces that Stripe looks
         * for.
         */
        $checkout = $checkouts->start($request->user(), Plan::from($validated['plan']), [
            'success_url' => route('subscription.complete').'?checkout=success&session_id={CHECKOUT_SESSION_ID}',
            'cancel_url' => route('settings.subscription').'?checkout=cancel',
        ]);

        return response()->json([
            'checkout_url' => $checkout->url,
        ]);
    }

    #[ExcludeRouteFromDocs]
    public function swap(Request $request, PlanSwapper $swapper, AccountQuota $quota, PostQuota $postQuota): JsonResponse
    {
        $validated = $request->validate([
            'plan' => ['required', Rule::in(['pro', 'growth', 'business', 'scale'])],
        ]);

        try {
            $swapper->swap($request->user(), Plan::from($validated['plan']));
        } catch (InvalidArgumentException $e) {
            abort(422, $e->getMessage());
        } catch (CardException) {
            abort(422, 'Payment could not be completed. Update your payment method in the billing portal and try again.');
        }

        return response()->json($this->payload($request->user()->fresh(), $quota, $postQuota));
    }

    #[ExcludeRouteFromDocs]
    public function portal(Request $request): JsonResponse
    {
        $url = $request->user()->billingPortalUrl(url('/posts'));

        return response()->json([
            'portal_url' => $url,
        ]);
    }

    #[ExcludeRouteFromDocs]
    public function cancel(Request $request): JsonResponse
    {
        $subscription = $request->user()->subscription();

        if (! $subscription || $subscription->canceled()) {
            abort(400, 'No active subscription to cancel.');
        }

        $subscription->cancel();

        return response()->json([
            'message' => 'Subscription cancelled.',
            'ends_at' => $subscription->ends_at,
        ]);
    }

    #[ExcludeRouteFromDocs]
    public function resume(Request $request): JsonResponse
    {
        $subscription = $request->user()->subscription();

        if (! $subscription || ! $subscription->onGracePeriod()) {
            abort(400, 'No subscription to resume.');
        }

        $subscription->resume();

        return response()->json([
            'message' => 'Subscription resumed.',
        ]);
    }
}
