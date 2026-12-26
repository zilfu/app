<?php

namespace App\Services;

use App\Enums\Plan;
use App\Models\User;
use Laravel\Cashier\Checkout;

/**
 * Opens a Stripe Checkout Session for a new subscription.
 *
 * Shared by the billing page and the paywall, which only differ in where the
 * browser goes.
 */
class SubscriptionCheckout
{
    public function __construct(private AccountQuota $quota) {}

    /**
     * @param  array<string, mixed>  $sessionOptions  Return/redirect options for the session.
     */
    public function start(User $user, Plan $plan, array $sessionOptions): Checkout
    {
        $priceId = $plan->priceId();

        if (! $priceId) {
            abort(422, "Stripe price for {$plan->label()} is not configured.");
        }

        /**
         * A gifted plan has no limits, so there is nothing to buy.
         */
        if ($user->hasGiftedPlan()) {
            abort(422, 'Gifted users do not need a paid plan.');
        }

        /**
         * Cashier doesn't check for an existing subscription, so a second
         * request would buy another one. Customers in their grace period should
         * resume instead.
         */
        $current = $user->subscription('default');

        /**
         * A trialist upgrades through this checkout. FreeTrial cancels the
         * trial once the paid subscription is live.
         */
        if ($current?->valid() && ! $current->onTrial()) {
            abort(422, 'You already have a subscription. Switch plans or resume from the billing page.');
        }

        /**
         * Checked last, so nobody is told to disconnect accounts their current
         * plan already covers.
         */
        $used = $this->quota->accountsUsed($user);

        if ($used > $plan->accountLimit()) {
            $excess = $used - $plan->accountLimit();
            $accounts = $excess === 1 ? 'account' : 'accounts';
            abort(422, "Disconnect {$excess} {$accounts} before subscribing to {$plan->label()}.");
        }

        /**
         * The free week is a separate subscription, so checkout never adds a
         * trial.
         */
        return $user->newSubscription('default', $priceId)->checkout($sessionOptions);
    }
}
