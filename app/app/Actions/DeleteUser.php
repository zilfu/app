<?php

namespace App\Actions;

use App\Jobs\RemoveFromMailingList;
use App\Jobs\RevokeYouTubeAccess;
use App\Models\Account;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;
use Laravel\Cashier\Cashier;

class DeleteUser
{
    /**
     * Delete the user and, through the database cascades, everything they own
     * or wrote. Their local subscription rows go first; callers must not
     * delete anyone Stripe may still bill.
     */
    public function handle(User $user): void
    {
        $channels = $this->youTubeChannels([$user->id]);

        DB::transaction(function () use ($user) {
            $user->subscriptions()->delete();
            $user->delete();
        });

        RevokeYouTubeAccess::dispatchForDeleted($channels);
    }

    /**
     * handle() for a selection, in one statement per table rather than a
     * delete pair per user. All or nothing, so keep it to an admin's explicit
     * selection.
     *
     * A query delete fires no model events, so the Resend contact removal the
     * User::deleted hook would queue is queued here, after the commit.
     *
     * @param  Collection<int, User>  $users
     */
    public function handleMany(Collection $users): void
    {
        if ($users->isEmpty()) {
            return;
        }

        $ids = $users->pluck('id')->all();
        $channels = $this->youTubeChannels($ids);

        DB::transaction(function () use ($ids) {
            Cashier::$subscriptionModel::query()->whereIn('user_id', $ids)->delete();
            User::query()->whereKey($ids)->delete();
        });

        RevokeYouTubeAccess::dispatchForDeleted($channels);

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
    private function youTubeChannels(array $userIds): Collection
    {
        return Account::query()
            ->where('social', 'youtube')
            ->whereHas('space', fn ($query) => $query->whereIn('user_id', $userIds))
            ->get();
    }
}
