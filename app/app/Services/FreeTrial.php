<?php

namespace App\Services;

use App\Actions\EnsurePersonalSpace;
use App\Enums\Plan;
use App\Enums\ResendEvent;
use App\Jobs\SendResendEvent;
use App\Models\OrganizationMember;
use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Laravel\Cashier\Subscription;
use RuntimeException;
use Stripe\ErrorObject;
use Stripe\Exception\InvalidRequestException;
use Throwable;

/**
 * The free Pro week a new owner can start without a card.
 *
 * It is a real Stripe subscription that cancels itself when no card was added,
 * so the normal subscription handling applies. This class decides who may start
 * one, ends it after an upgrade, and reports it to Resend.
 */
class FreeTrial
{
    public const DAYS = 7;

    public function __construct(private EnsurePersonalSpace $personalSpace) {}

    /**
     * Determine if this user may start the trial: an owner who has never had a
     * plan or a trial.
     *
     * Members of someone else's organization use that owner's plan. Email
     * verification is a separate check.
     */
    public function eligible(User $user): bool
    {
        return ! $user->hasGiftedPlan()
            && ! $user->hasLegacyFreePlan()
            && ! $user->hasUsedTrial()
            && ! $user->subscriptions()->exists()
            && ! $this->belongsToAnotherOrganization($user);
    }

    /**
     * Start the trial once, and return whether this call started it.
     *
     * The user is marked first, so a double click can't create two
     * subscriptions. After a failed call the mark is only removed when Stripe
     * confirms there is no subscription, because a timeout can hide one.
     *
     * @throws \Stripe\Exception\ApiErrorException when Stripe refuses
     */
    public function start(User $user): bool
    {
        $priceId = Plan::Pro->priceId() ?? throw new RuntimeException('Stripe price for Pro is not configured.');

        $claimed = User::query()
            ->whereKey($user->id)
            ->whereNull('trial_started_at')
            ->update(['trial_started_at' => now()]) === 1;

        if (! $claimed) {
            $user->refresh();

            return false;
        }

        try {
            $subscription = $user->newSubscription('default', $priceId)
                ->trialDays(self::DAYS)
                ->create(subscriptionOptions: [
                    'trial_settings' => ['end_behavior' => ['missing_payment_method' => 'cancel']],
                ]);
        } catch (Throwable $e) {
            if (! $this->subscriptionMayExist($user)) {
                User::query()->whereKey($user->id)->update(['trial_started_at' => null]);
            }

            throw $e;
        }

        $user->refresh();
        $this->personalSpace->handle($user);

        SendResendEvent::dispatch($user, ResendEvent::TrialStarted, [
            'trial_ends_at' => $subscription->trial_ends_at->toIso8601String(),
        ]);

        return true;
    }

    /**
     * Report that a trialist added a card, so the reminder emails stop.
     */
    public function reportConversion(User $user): void
    {
        $subscription = $user->subscription('default');

        /**
         * A cancelled trial won't convert, whatever card is on file.
         */
        if (! $subscription?->onTrial() || $subscription->onGracePeriod() || ! $user->hasDefaultPaymentMethod()) {
            return;
        }

        if (Cache::add("trial-converted:{$subscription->stripe_id}", true, now()->addDays(30))) {
            SendResendEvent::dispatch($user, ResendEvent::TrialConverted);
        }
    }

    /**
     * Cancel the trial that a paid subscription has just replaced.
     *
     * An upgrade starts a second subscription instead of converting the trial,
     * so leaving checkout keeps the trial running.
     */
    public function retireReplacedTrials(User $user): void
    {
        $current = $user->subscription('default');

        if (! $current?->valid() || $current->onTrial()) {
            return;
        }

        $user->subscriptions()
            ->where('type', 'default')
            ->whereKeyNot($current->getKey())
            ->where('stripe_status', 'trialing')
            ->get()
            ->each(function (Subscription $trial) use ($user): void {
                $this->cancelTrial($trial);

                if (Cache::add("trial-converted:{$trial->stripe_id}", true, now()->addDays(30))) {
                    SendResendEvent::dispatch($user, ResendEvent::TrialConverted);
                }
            });
    }

    /**
     * Cancel a trial that Stripe may have already ended.
     *
     * The return from checkout and the webhook can both get here at once, and
     * Stripe answers the second one that the subscription doesn't exist.
     *
     * @throws \Stripe\Exception\ApiErrorException when Stripe refuses for another reason
     */
    private function cancelTrial(Subscription $trial): void
    {
        try {
            $trial->cancelNow();
        } catch (InvalidRequestException $e) {
            if ($e->getStripeCode() !== ErrorObject::CODE_RESOURCE_MISSING) {
                throw $e;
            }

            $trial->markAsCanceled();
        }
    }

    /**
     * Report a trial that ran out or was cancelled, once per subscription.
     *
     * A trial replaced by a paid plan doesn't count.
     *
     * @param  array<string, mixed>  $stripeSubscription  the `data.object` of a customer.subscription.deleted event
     */
    public function reportEnd(User $user, array $stripeSubscription): bool
    {
        if ($user->onPaidPlan()) {
            return false;
        }

        $trialEnd = $stripeSubscription['trial_end'] ?? null;
        $endedAt = $stripeSubscription['ended_at'] ?? null;

        if (! $trialEnd || ! $endedAt || abs($endedAt - $trialEnd) > 3600) {
            return false;
        }

        if (! $user->hasGiftedPlan() && Cache::add("trial-ended:{$stripeSubscription['id']}", true, now()->addDays(30))) {
            SendResendEvent::dispatch($user, ResendEvent::TrialEnded);
        }

        return true;
    }

    /**
     * Determine if the free week ended and no plan followed.
     *
     * Cashier clears the trial date when it cancels, so this checks whether the
     * subscription ended within two weeks of the trial. A paid one runs for at
     * least a month.
     */
    public function endedWithoutConverting(User $user): bool
    {
        if (! $user->hasUsedTrial() || $user->onPaidPlan()) {
            return false;
        }

        $endsAt = $user->subscriptions()->where('type', 'default')->latest()->first()?->ends_at;

        return $endsAt !== null
            && $endsAt->lte($user->trial_started_at->copy()->addDays(self::DAYS + 14));
    }

    /**
     * Determine if this user can start the trial right now.
     */
    public function offerable(User $user): bool
    {
        return $this->eligible($user) && ! $this->awaitsVerification($user);
    }

    /**
     * Determine if this user must confirm their email before the trial can
     * start.
     */
    public function mustVerifyForTrial(User $user): bool
    {
        return $this->eligible($user) && $this->awaitsVerification($user);
    }

    public function awaitsVerification(User $user): bool
    {
        return config('auth.verify_email_before_trial') && ! $user->hasVerifiedEmail();
    }

    /**
     * Determine if a failed call might still have created a subscription. When
     * Stripe can't be asked, assume it did.
     */
    private function subscriptionMayExist(User $user): bool
    {
        if ($user->subscriptions()->exists()) {
            return true;
        }

        if (! $user->hasStripeId()) {
            return false;
        }

        try {
            return $user->stripe()->subscriptions->all([
                'customer' => $user->stripe_id,
                'status' => 'all',
                'limit' => 1,
            ])->data !== [];
        } catch (Throwable) {
            return true;
        }
    }

    private function belongsToAnotherOrganization(User $user): bool
    {
        return OrganizationMember::query()
            ->where('user_id', $user->id)
            ->whereHas('organization', fn ($organization) => $organization->where('user_id', '!=', $user->id))
            ->exists();
    }
}
