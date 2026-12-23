<?php

namespace App\Services;

use App\Enums\PostStatus;
use App\Models\Account;
use App\Models\MetricSnapshot;
use App\Models\Organization;
use App\Models\Post;
use App\Services\Analytics\Reporting\AccountReport;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

/**
 * What one organization's weekly digest says: the posts it published in the
 * seven days before a Saturday, and how each account it published to did.
 *
 * Interactions and followers stay per account. The analytics pages never add
 * them across platforms, and a follower total mixing Pinterest and Instagram
 * would hide which account moved.
 */
class WeeklyDigestBuilder
{
    /** Quiet weeks in a row that still get a digest, before it goes silent. */
    public const QUIET_WEEKS = 3;

    public function __construct(
        private readonly AccountReport $reports,
        private readonly AccountQuota $quota,
    ) {}

    /**
     * Zero published and zero failed is a quiet week, which the email turns
     * into a reminder to schedule posts. Null when no digest is due: there is
     * no account to post to, or the reminder would not help.
     *
     * @param  string  $day  The local date the digest goes out on; the week is the seven days before it.
     * @return array{organization: string, published: int, published_change_pct: float|null, failed: int, spaces: list<array{name: string, accounts: list<array{platform: string, name: string, published: int, interactions: int|null, interactions_change_pct: float|null, followers: int|null, followers_change: int|null}>}>}|null
     */
    public function for(Organization $organization, string $day): ?array
    {
        $timezone = $organization->timezone ?: 'UTC';
        $from = Carbon::parse($day, $timezone)->startOfDay()->subDays(7);
        $to = $from->copy()->addDays(6)->endOfDay();
        $previousFrom = $from->copy()->subDays(7);
        $previousTo = $from->copy()->subDay()->endOfDay();

        $accounts = Account::query()
            ->whereIn('space_id', $organization->spaces()->select('id'))
            ->with('space:id,name')
            ->get();

        if ($accounts->isEmpty()) {
            return null;
        }

        $ids = $accounts->pluck('id')->all();
        $published = $this->publishedByAccount($ids, $from, $to);
        $total = (int) $published->sum();
        $failed = $this->failed($ids, $from, $to);

        if ($total === 0 && $failed === 0 && ! $this->remindsAfterQuietWeek($organization, $ids, $from)) {
            return null;
        }

        $active = $accounts->filter(fn (Account $account): bool => $published->has($account->id))->values();
        $summaries = collect($this->reports->summaries($active, $from, $to, $timezone))
            ->keyBy(fn (array $summary): int => $summary['account']['id']);
        $followers = $this->followers($active->pluck('id')->all(), $from, $to);

        /** @var array<string, string> $platforms */
        $platforms = config('oauth.platform_names', []);

        $spaces = $active
            ->groupBy('space_id')
            ->map(fn (Collection $accounts): array => [
                'name' => $accounts->first()->space->name,
                'accounts' => $accounts
                    ->map(function (Account $account) use ($published, $summaries, $followers, $platforms): array {
                        $interactions = $summaries->get($account->id)['interactions'] ?? null;

                        return [
                            'platform' => $platforms[$account->social] ?? ucfirst($account->social),
                            'name' => $account->display_name ?: (string) $account->handler,
                            'published' => (int) $published->get($account->id),
                            'interactions' => $interactions['value'] ?? null,
                            'interactions_change_pct' => $interactions['change_pct'] ?? null,
                            'followers' => $followers[$account->id]['value'] ?? null,
                            'followers_change' => $followers[$account->id]['change'] ?? null,
                        ];
                    })
                    ->sortByDesc('published')
                    ->values()
                    ->all(),
            ])
            ->sortBy('name', SORT_NATURAL | SORT_FLAG_CASE)
            ->values()
            ->all();

        $previous = (int) $this->publishedByAccount($ids, $previousFrom, $previousTo)->sum();

        return [
            'organization' => $organization->name,
            'published' => $total,
            'published_change_pct' => $previous > 0 ? round((($total - $previous) / $previous) * 100, 1) : null,
            'failed' => $failed,
            'spaces' => $spaces,
        ];
    }

    /**
     * Whether a quiet week is worth an email. Not when posts are already on
     * their way, when the owner has no plan to schedule with, or after
     * QUIET_WEEKS in a row: someone who ignored that many reminders will only
     * mark the next one as spam.
     *
     * An organization that never posted counts its quiet weeks from the one it
     * was created in.
     *
     * @param  list<int>  $accountIds
     */
    private function remindsAfterQuietWeek(Organization $organization, array $accountIds, Carbon $from): bool
    {
        $since = $from->copy()->subWeeks(self::QUIET_WEEKS);
        $until = $from->copy()->subSecond();

        $wasActive = $organization->created_at->between($since, $until)
            || $this->publishedByAccount($accountIds, $since, $until)->isNotEmpty()
            || $this->failed($accountIds, $since, $until) > 0;

        return $wasActive
            && $this->quota->hasPlanAccess($organization->user)
            && $this->ownPosts($accountIds)
                ->whereIn('status', [PostStatus::Scheduled, PostStatus::Processing, PostStatus::PendingApproval])
                ->doesntExist();
    }

    /**
     * Posts the organization published itself. Imports and thread replies are
     * left out, the way the post quota counts them: an import was published
     * somewhere else, and a thread is one post however many parts it has.
     *
     * @param  list<int>  $accountIds
     * @return Collection<int, int>
     */
    private function publishedByAccount(array $accountIds, Carbon $from, Carbon $to): Collection
    {
        return $this->ownPosts($accountIds)
            ->where('status', PostStatus::Published)
            ->publishedBetween($from, $to)
            ->selectRaw('account_id, count(*) as total')
            ->groupBy('account_id')
            ->pluck('total', 'account_id');
    }

    /**
     * Posts that failed during the week and are still in error. A failure that
     * was retried or rescheduled since is no longer something to look at.
     *
     * @param  list<int>  $accountIds
     */
    private function failed(array $accountIds, Carbon $from, Carbon $to): int
    {
        return $this->ownPosts($accountIds)
            ->where('status', PostStatus::Error)
            ->whereBetween('updated_at', [$from->copy()->utc(), $to->copy()->utc()])
            ->count();
    }

    /**
     * @param  list<int>  $accountIds
     * @return Builder<Post>
     */
    private function ownPosts(array $accountIds): Builder
    {
        return Post::query()
            ->whereIn('account_id', $accountIds)
            ->whereNull('parent_id')
            ->whereNull('metadata->imported_at');
    }

    /**
     * The latest follower count in the week, and its change since the last
     * count before the week began. An account whose first snapshot falls
     * inside the week is measured from that one instead.
     *
     * Compared as date strings because `date` is a DATE column holding the
     * day a snapshot describes, not an instant.
     *
     * @param  list<int>  $accountIds
     * @return array<int, array{value: int, change: int|null}>
     */
    private function followers(array $accountIds, Carbon $from, Carbon $to): array
    {
        if ($accountIds === []) {
            return [];
        }

        $start = $from->toDateString();
        $snapshots = MetricSnapshot::query()
            ->where('subject_type', (new Account)->getMorphClass())
            ->whereIn('subject_id', $accountIds)
            ->whereDate('date', '>=', $from->copy()->subDays(7)->toDateString())
            ->whereDate('date', '<=', $to->toDateString())
            ->orderBy('date')
            ->get(['id', 'subject_id', 'date', 'metrics']);

        $followers = [];

        foreach ($snapshots->groupBy('subject_id') as $accountId => $rows) {
            $rows = $rows->filter(fn (MetricSnapshot $row): bool => isset($row->metrics['followers']));
            $inWeek = $rows->filter(fn (MetricSnapshot $row): bool => $row->date->toDateString() >= $start);

            if ($inWeek->isEmpty()) {
                continue;
            }

            $latest = $inWeek->last();
            $baseline = $rows->filter(fn (MetricSnapshot $row): bool => $row->date->toDateString() < $start)->last()
                ?? $inWeek->first();

            $followers[(int) $accountId] = [
                'value' => (int) $latest->metrics['followers'],
                'change' => $baseline->is($latest)
                    ? null
                    : (int) $latest->metrics['followers'] - (int) $baseline->metrics['followers'],
            ];
        }

        return $followers;
    }
}
