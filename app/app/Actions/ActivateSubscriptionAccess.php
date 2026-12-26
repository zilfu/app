<?php

namespace App\Actions;

use App\Models\User;
use App\Services\AccountParker;
use App\Services\FreeTrial;
use App\Services\TeamMembershipManager;
use Illuminate\Support\Facades\DB;

class ActivateSubscriptionAccess
{
    public function __construct(
        private EnsurePersonalSpace $personalSpace,
        private AccountParker $accounts,
        private TeamMembershipManager $memberships,
        private FreeTrial $trial,
    ) {}

    /**
     * Give the user everything a paid plan includes, after checkout or a
     * webhook.
     */
    public function handle(User $user): void
    {
        DB::transaction(function () use ($user): void {
            $owner = User::query()->lockForUpdate()->findOrFail($user->id);

            if (! $owner->onPaidPlan()) {
                return;
            }

            $owner->forfeitLegacyFreePlan();
            $this->personalSpace->handle($owner);
            $this->accounts->unpark($owner);
            $this->memberships->activate($owner);
        });

        /**
         * Runs after the transaction, because it calls Stripe.
         */
        $this->trial->retireReplacedTrials(User::query()->findOrFail($user->id));
    }
}
