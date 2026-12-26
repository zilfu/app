<?php

namespace App\Http\Controllers\Web;

use App\Actions\ActivateSubscriptionAccess;
use App\Actions\AdoptSubscriptionPaymentMethod;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Laravel\Cashier\Cashier;
use Stripe\Exception\ApiErrorException;
use Stripe\Subscription as StripeSubscription;
use Throwable;

/**
 * Where Stripe Checkout returns the browser after a payment.
 *
 * Billing checkouts return to billing, and paywall ones continue into the app
 * or to the URL stored before sign-up.
 *
 * The subscription only arrives by webhook, which may be later than this
 * request. Until then a plan switch could end the trial and charge the card, so
 * this saves the same rows the webhook would.
 */
class CheckoutCompleteController extends Controller
{
    public function __construct(
        private ActivateSubscriptionAccess $access,
        private AdoptSubscriptionPaymentMethod $paymentMethod,
    ) {}

    public function __invoke(Request $request): RedirectResponse
    {
        $destination = $request->query('source') === 'paywall'
            ? redirect()->intended(route('dashboard'))->getTargetUrl()
            : route('settings.subscription').'?checkout=success';

        $user = $request->user();
        $sessionId = $request->query('session_id');

        if (! is_string($sessionId) || $sessionId === '' || ! $user->hasStripeId()) {
            return redirect()->to($destination);
        }

        try {
            $session = Cashier::stripe()->checkout->sessions->retrieve($sessionId, [
                'expand' => ['subscription.items.data.price'],
            ]);
        } catch (ApiErrorException $e) {
            report($e);

            return redirect()->to($destination);
        }

        $subscription = $session->subscription;

        /**
         * The session id comes from the URL, so ignore one that belongs to
         * another customer.
         */
        if (! $subscription instanceof StripeSubscription || $session->customer !== $user->stripe_id) {
            return redirect()->to($destination);
        }

        try {
            $this->sync($user, $subscription);
            $this->access->handle($user);
            $this->paymentMethod->handle($user, $subscription->default_payment_method);
        } catch (Throwable $e) {
            /**
             * The card has already been charged, so nothing here may show an
             * error page. The webhook saves the subscription anyway.
             */
            report($e);
        }

        return redirect()->to($destination);
    }

    /**
     * Save the subscription as Cashier's webhook handler would, including its
     * items.
     *
     * That handler skips subscriptions it already knows, so items left out here
     * would never be added. Unlike the handler, this also reads a scheduled
     * cancellation.
     */
    private function sync(User $user, StripeSubscription $subscription): void
    {
        $items = $subscription->items->data;
        $firstItem = $items[0] ?? null;

        if (! $firstItem) {
            return;
        }

        $isSinglePrice = count($items) === 1;
        $endsAt = $subscription->cancel_at ?? $subscription->canceled_at;

        $local = $user->subscriptions()->updateOrCreate([
            'stripe_id' => $subscription->id,
        ], [
            'type' => $subscription->metadata->type ?? $subscription->metadata->name ?? 'default',
            'stripe_status' => $subscription->status,
            'stripe_price' => $isSinglePrice ? $firstItem->price->id : null,
            'quantity' => $isSinglePrice ? ($firstItem->quantity ?? null) : null,
            'trial_ends_at' => $subscription->trial_end ? Carbon::createFromTimestamp($subscription->trial_end) : null,
            'ends_at' => $endsAt ? Carbon::createFromTimestamp($endsAt) : null,
        ]);

        /**
         * The webhook listener records the trial too, but a webhook can get
         * lost, and the customer could then start a second trial.
         */
        if ($subscription->trial_end && ! $user->hasUsedTrial()) {
            $user->forceFill([
                'trial_started_at' => Carbon::createFromTimestamp($subscription->trial_start ?? $subscription->trial_end),
            ])->save();
        }

        foreach ($items as $item) {
            $local->items()->updateOrCreate([
                'stripe_id' => $item->id,
            ], [
                'stripe_product' => $item->price->product,
                'stripe_price' => $item->price->id,
                'quantity' => $item->quantity ?? null,
            ]);
        }
    }
}
