<?php

namespace App\Actions;

use App\Models\User;
use Stripe\StripeObject;

/**
 * Makes the card of a new subscription the customer's default too.
 *
 * Stripe Checkout only stores the card on the subscription, while Cashier only
 * reads the customer's default. An existing default is kept.
 */
class AdoptSubscriptionPaymentMethod
{
    /**
     * @param  string|array<string, mixed>|StripeObject|null  $paymentMethod  the subscription's `default_payment_method`, expanded or not
     */
    public function handle(User $user, string|array|StripeObject|null $paymentMethod): void
    {
        $id = is_string($paymentMethod) ? $paymentMethod : ($paymentMethod['id'] ?? null);

        if (! is_string($id) || $id === '' || ! $user->hasStripeId() || $user->hasDefaultPaymentMethod()) {
            return;
        }

        $user->updateDefaultPaymentMethod($id);
    }
}
