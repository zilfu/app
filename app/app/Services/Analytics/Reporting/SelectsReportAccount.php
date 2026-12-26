<?php

namespace App\Services\Analytics\Reporting;

use App\Models\Account;
use App\Models\Post;
use App\Models\Space;
use Illuminate\Support\Collection;

/**
 * Picks which account the analytics surfaces open on.
 */
trait SelectsReportAccount
{
    /**
     * Get the requested account, or fail with a 404 when it isn't in the space.
     *
     * The export uses this, because nothing in a downloaded file would reveal
     * that it covers another account.
     *
     * @param  Collection<int, Account>  $accounts
     */
    protected function selectAccountOrFail(Collection $accounts, mixed $requested): ?Account
    {
        $id = is_scalar($requested) ? (int) $requested : 0;

        if ($id > 0 && $accounts->firstWhere('id', $id) === null) {
            abort(404);
        }

        return $this->selectAccount($accounts, $requested);
    }

    /**
     * Get the requested account, or the one most likely to have something to
     * show.
     *
     * Connected accounts come first, then the most recently published, then
     * alphabetical order.
     *
     * @param  Collection<int, Account>  $accounts
     */
    protected function selectAccount(Collection $accounts, mixed $requested): ?Account
    {
        if ($accounts->isEmpty()) {
            return null;
        }

        $requested = is_scalar($requested) ? (int) $requested : 0;

        if ($requested > 0) {
            $match = $accounts->firstWhere('id', $requested);

            if ($match !== null) {
                return $match;
            }
        }

        $lastPublished = Post::query()
            ->whereIn('account_id', $accounts->pluck('id'))
            ->analyticsEligible()
            ->selectRaw('account_id, MAX(published_at) as last_published_at')
            ->groupBy('account_id')
            ->pluck('last_published_at', 'account_id');

        /**
         * Swapped, to sort the publish date in descending order.
         */
        return $accounts
            ->sort(fn (Account $a, Account $b): int => [
                $a->disconnected_at !== null,
                $lastPublished[$b->id] ?? '',
                mb_strtolower($a->display_name),
            ] <=> [
                $b->disconnected_at !== null,
                $lastPublished[$a->id] ?? '',
                mb_strtolower($b->display_name),
            ])
            ->first();
    }

    /**
     * Get the accounts a space can report on, in picker order.
     *
     * Disconnected accounts stay listed, because their collected data is still
     * there.
     *
     * @return Collection<int, Account>
     */
    protected function reportableAccounts(Space $space): Collection
    {
        return $space->accounts()->orderBy('display_name')->get();
    }
}
