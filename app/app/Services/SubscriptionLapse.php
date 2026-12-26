<?php

namespace App\Services;

use Laravel\Cashier\Cashier;

/**
 * Determines if a subscription ended because the customer stopped paying.
 *
 * Stripe marks its own cancellations with a reason. When someone cancels an
 * overdue subscription by hand there is none, but its latest invoice is still
 * unpaid.
 */
class SubscriptionLapse
{
    /**
     * Stripe's reasons that mean the money never arrived.
     */
    private const NON_PAYMENT_REASONS = ['payment_failed', 'payment_disputed'];

    /**
     * The invoice states that mean it was never paid.
     */
    private const UNPAID_INVOICE_STATUSES = ['open', 'uncollectible'];

    /**
     * @param  array<string, mixed>  $subscription  the `data.object` of a customer.subscription.deleted event
     */
    public function endedForNonPayment(array $subscription): bool
    {
        $reason = $subscription['cancellation_details']['reason'] ?? null;

        if (in_array($reason, self::NON_PAYMENT_REASONS, true)) {
            return true;
        }

        $invoice = $subscription['latest_invoice'] ?? null;

        if ($invoice === null) {
            return false;
        }

        /**
         * Webhooks only carry the invoice's id. If the lookup fails, Stripe
         * sends the webhook again.
         */
        $status = is_array($invoice)
            ? ($invoice['status'] ?? null)
            : $this->invoiceStatus($invoice);

        return in_array($status, self::UNPAID_INVOICE_STATUSES, true);
    }

    protected function invoiceStatus(string $invoiceId): ?string
    {
        return Cashier::stripe()->invoices->retrieve($invoiceId)->status;
    }
}
