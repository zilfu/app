<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Carbon;
use Laravel\Cashier\Cashier;
use Laravel\Cashier\Events\WebhookHandled;
use Stripe\Exception\ApiErrorException;
use Stripe\Subscription as StripeSubscription;

/**
 * Catches trials that ended at Stripe but whose webhook never arrived, which
 * would otherwise stay on Pro forever.
 *
 * It updates the row like Cashier would and dispatches WebhookHandled again, so
 * the normal listener does the rest.
 */
class ReconcileTrialsCommand extends Command
{
    protected $signature = 'trials:reconcile';

    protected $description = 'Replay the Stripe outcome of trials whose end webhook never arrived';

    private const ENDED = [StripeSubscription::STATUS_CANCELED, StripeSubscription::STATUS_INCOMPLETE_EXPIRED];

    public function handle(): int
    {
        $fixed = 0;

        Cashier::$subscriptionModel::query()
            ->where('stripe_status', StripeSubscription::STATUS_TRIALING)
            ->where('trial_ends_at', '<', now()->subHours(6))
            ->chunkById(100, function ($subscriptions) use (&$fixed): void {
                foreach ($subscriptions as $subscription) {
                    try {
                        $stripe = $subscription->asStripeSubscription();
                    } catch (ApiErrorException $e) {
                        report($e);

                        continue;
                    }

                    /**
                     * Still in trial, so its end date was moved.
                     */
                    if ($stripe->status === StripeSubscription::STATUS_TRIALING) {
                        $subscription->forceFill([
                            'trial_ends_at' => $stripe->trial_end ? Carbon::createFromTimestamp($stripe->trial_end) : null,
                        ])->save();

                        continue;
                    }

                    if (in_array($stripe->status, self::ENDED, true)) {
                        $subscription->skipTrial()->markAsCanceled();
                        $type = 'customer.subscription.deleted';
                    } else {
                        $subscription->forceFill([
                            'stripe_status' => $stripe->status,
                            'trial_ends_at' => $stripe->trial_end ? Carbon::createFromTimestamp($stripe->trial_end) : null,
                        ])->save();
                        $type = 'customer.subscription.updated';
                    }

                    event(new WebhookHandled(['type' => $type, 'data' => ['object' => $stripe->toArray()]]));
                    $fixed++;
                }
            });

        $this->info("Reconciled {$fixed} trial(s).");

        return self::SUCCESS;
    }
}
