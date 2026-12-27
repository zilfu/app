<?php

namespace App\Actions;

use App\Jobs\RemoveFromMailingList;
use App\Jobs\RevokeGoogleAccess;
use App\Models\Account;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;
use Laravel\Cashier\Cashier;

class DeleteUser
{
    /**
     * Delete the user and, through the database cascades, everything they own.
     *
     * Callers must not delete anyone Stripe may still bill.
     */
    public function handle(User $user): void
    {
        $googleAccounts = $this->googleAccounts([$user->id]);

        DB::transaction(function () use ($user) {
            $user->subscriptions()->delete();
            $user->delete();
        });

        RevokeGoogleAccess::dispatchForDeleted($googleAccounts);
    }

    /**
     * Delete several users with one statement per table.
     *
     * A query delete fires no model events, so the Resend contacts are removed
     * here.
     *
     * @param  Collection<int, User>  $users
     */
    public function handleMany(Collection $users): void
    {
        if ($users->isEmpty()) {
            return;
        }

        $ids = $users->pluck('id')->all();
        $googleAccounts = $this->googleAccounts($ids);

        DB::transaction(function () use ($ids) {
            Cashier::$subscriptionModel::query()->whereIn('user_id', $ids)->delete();
            User::query()->whereKey($ids)->delete();
        });

        RevokeGoogleAccess::dispatchForDeleted($googleAccounts);

        if (config('services.resend.segment_id')) {
            DB::afterCommit(fn () => Queue::bulk(
                $users->map(fn (User $user) => new RemoveFromMailingList($user->email))->all(),
            ));
        }
    }

    /**
     * @param  array<int, int>  $userIds
     * @return Collection<int, Account>
     */
    private function googleAccounts(array $userIds): Collection
    {
        return Account::query()
            ->whereIn('social', RevokeGoogleAccess::SOCIALS)
            ->whereHas('space', fn ($query) => $query->whereIn('user_id', $userIds))
            ->get();
    }
}
