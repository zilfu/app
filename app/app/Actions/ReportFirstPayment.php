<?php

namespace App\Actions;

use App\Jobs\ReportSubscriptionToMeta;
use App\Models\AdAttribution;
use App\Models\User;
use App\Services\MetaConversionsApi;
use Illuminate\Support\Facades\DB;
use Money\Currencies\ISOCurrencies;
use Money\Currency;
use Money\Formatter\DecimalMoneyFormatter;
use Money\Money;

/**
 * Tells Meta that someone who signed up with marketing consent now pays, so
 * Ads Manager can show which ad brought a customer and not only a sign-up.
 */
class ReportFirstPayment
{
    public function __construct(private MetaConversionsApi $meta) {}

    /**
     * @param  array<string, mixed>  $invoice  the `data.object` of an invoice.payment_succeeded event
     */
    public function handle(User $user, array $invoice): void
    {
        $amount = $invoice['amount_paid'] ?? 0;

        // Starting the free trial "pays" an invoice of zero.
        if ($amount <= 0 || ! $this->meta->isConfigured()) {
            return;
        }

        // Rolled back when the job cannot be queued, so Stripe's retry reports it.
        DB::transaction(function () use ($user, $invoice, $amount): void {
            $attribution = AdAttribution::query()->usable()->where('user_id', $user->id)->first();

            // Whoever deletes the row reports the payment, so duplicate deliveries send one.
            if (! $attribution || AdAttribution::query()->whereKey($attribution->id)->delete() !== 1) {
                return;
            }

            $currency = strtoupper($invoice['currency']);

            ReportSubscriptionToMeta::dispatch([
                'event_id' => $invoice['id'],
                'event_time' => $invoice['status_transitions']['paid_at'] ?? now()->getTimestamp(),
                'email' => $user->email,
                'user_id' => $user->id,
                'fbp' => $attribution->fbp,
                'fbc' => $attribution->fbc,
                // Stripe counts in the smallest unit, which is not always a hundredth.
                'value' => (float) (new DecimalMoneyFormatter(new ISOCurrencies))->format(new Money($amount, new Currency($currency))),
                'currency' => $currency,
            ]);
        });
    }
}
