<?php

namespace App\Services;

use App\Enums\PostCreatedWith;
use App\Enums\PostStatus;
use App\Http\Requests\Backoffice\IndexPostRequest;
use App\Http\Resources\BackofficePublishedPostResource;
use App\Models\Account;
use App\Models\Organization;
use App\Models\Post;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

class BackofficePostReport
{
    private const PER_PAGE = 50;

    private const TOP_POSTERS = 10;

    private const POST_DATE = 'CASE WHEN posts.status = 1 THEN COALESCE(posts.published_at, posts.scheduled_at, posts.created_at) ELSE COALESCE(posts.scheduled_at, posts.created_at) END';

    public function __construct(private BackofficeProfile $profile) {}

    public function data(IndexPostRequest $request, ?Organization $organization = null): array
    {
        $filters = $request->validated();
        $filters['statuses'] = array_values(array_unique(array_map('intval', $filters['statuses'])));
        $filters['sources'] = array_values(array_unique($filters['sources']));
        $from = CarbonImmutable::parse($filters['from'], 'UTC')->startOfDay();
        $to = CarbonImmutable::parse($filters['to'], 'UTC')->startOfDay();
        $query = Post::query()
            ->whereNull('posts.parent_id')
            ->whereNull('posts.metadata->imported_at')
            ->whereIn('posts.status', $filters['statuses'])
            ->whereRaw('('.self::POST_DATE.') >= ?', [$from])
            ->whereRaw('('.self::POST_DATE.') < ?', [$to->addDay()]);

        if ($organization !== null) {
            $query->whereHas('account.space', fn (Builder $space) => $space->where('organization_id', $organization->id));
        }

        if ($filters['sources'] !== []) {
            $query->where(fn (Builder $source) => $source
                ->whereIn('posts.created_with', $filters['sources'])
                ->when(in_array(PostCreatedWith::UNKNOWN, $filters['sources'], true), fn (Builder $unknown) => $unknown->orWhereNull('posts.created_with')));
        }

        if (! empty($filters['account_id'])) {
            $filters['account_id'] = (string) $filters['account_id'];
            $query->where('posts.account_id', $filters['account_id']);
        }

        $posts = (clone $query)
            ->select('posts.*')->selectRaw(self::POST_DATE.' as activity_at')
            ->with(['user:id,name,email', 'account:id,space_id,social,display_name,handler,avatar', 'account.space:id,name'])
            ->orderByDesc('activity_at')->latest('posts.id')
            ->paginate(self::PER_PAGE)
            ->appends($filters);
        $activity = $this->postActivity($query, $from, $to);

        return [
            'filters' => $filters,
            ...($organization !== null ? [
                'account_options' => Account::query()
                    ->whereHas('space', fn (Builder $space) => $space->where('organization_id', $organization->id))
                    ->with('space:id,name')
                    ->orderBy('display_name')->orderBy('id')
                    ->get(['id', 'space_id', 'display_name', 'handler', 'social'])
                    ->map(fn (Account $account): array => [
                        'value' => (string) $account->id,
                        'label' => ($account->display_name ?: $account->handler ?: 'Account #'.$account->id)
                            .' ('.$account->social.') — '.$account->space->name,
                    ])->all(),
            ] : []),
            'status_options' => array_map(fn (PostStatus $status): array => [
                'value' => $status->value,
                'label' => $status === PostStatus::PendingApproval ? 'Pending approval' : $status->name,
            ], PostStatus::cases()),
            'source_options' => PostCreatedWith::writtenSources(),
            'published_per_day' => $activity['days'],
            'posts_by_social' => $activity['socials'],
            'posts_by_source' => array_values(array_filter(
                $this->profile->postSources($query),
                fn (array $row): bool => $filters['sources'] === [] || in_array($row['source'], $filters['sources'], true),
            )),
            'posters' => $this->posters($query),
            'published_posts' => BackofficePublishedPostResource::collection($posts),
        ];
    }

    /** @param Builder<Post> $query */
    private function postActivity(Builder $query, CarbonImmutable $from, CarbonImmutable $to): array
    {
        $date = 'DATE('.self::POST_DATE.')';
        $counts = (clone $query)->leftJoin('accounts', 'accounts.id', '=', 'posts.account_id')
            ->selectRaw($date.' as date, posts.status, accounts.social, COUNT(*) as count')
            ->groupByRaw($date.', posts.status, accounts.social')->get();
        $countsByDate = $counts->groupBy('date');

        $days = [];
        for ($day = $from; $day <= $to; $day = $day->addDay()) {
            $rows = $countsByDate->get($day->toDateString(), collect());
            $days[] = [
                'date' => $day->toDateString(),
                'count' => (int) $rows->sum('count'),
                'statuses' => $this->statusCounts($rows),
                'socials' => $rows->whereNotNull('social')->groupBy('social')
                    ->map(fn ($rows, string $social): array => ['social' => $social, 'count' => (int) $rows->sum('count')])
                    ->sortByDesc('count')->values()->all(),
            ];
        }

        $socials = $counts->whereNotNull('social')->groupBy('social')
            ->map(fn (Collection $rows, string $social): array => [
                'social' => $social,
                'count' => (int) $rows->sum('count'),
                'statuses' => $this->statusCounts($rows),
            ])
            ->sortByDesc('count')->values()->all();

        return ['days' => $days, 'socials' => $socials];
    }

    /**
     * Get how many people wrote the matching posts, and the busiest ones.
     *
     * @param  Builder<Post>  $query
     */
    private function posters(Builder $query): array
    {
        $authored = (clone $query)->whereNotNull('posts.user_id');
        $total = (clone $authored)->distinct()->count('posts.user_id');

        $top = (clone $authored)
            ->selectRaw('posts.user_id, COUNT(*) as posts')
            ->selectRaw('SUM(CASE WHEN posts.status = ? THEN 1 ELSE 0 END) as published', [PostStatus::Published->value])
            ->selectRaw('SUM(CASE WHEN posts.status = ? THEN 1 ELSE 0 END) as failed', [PostStatus::Error->value])
            ->groupBy('posts.user_id')
            ->orderByDesc('posts')->orderBy('posts.user_id')
            ->limit(self::TOP_POSTERS)->toBase()->get();

        $userIds = $top->pluck('user_id')->all();
        $users = User::query()->whereIn('id', $userIds)->get(['id', 'name', 'email'])->keyBy('id');
        $socials = (clone $authored)->whereIn('posts.user_id', $userIds)
            ->join('accounts', 'accounts.id', '=', 'posts.account_id')
            ->selectRaw('posts.user_id, accounts.social, COUNT(*) as posts')
            ->groupBy('posts.user_id', 'accounts.social')->toBase()->get()
            ->groupBy('user_id');
        $sources = (clone $authored)->whereIn('posts.user_id', $userIds)
            ->selectRaw('posts.user_id, posts.created_with, COUNT(*) as posts')
            ->groupBy('posts.user_id', 'posts.created_with')->toBase()->get()
            ->groupBy('user_id');

        return [
            'total' => $total,
            'top' => $top->map(fn (object $row): array => [
                'id' => (int) $row->user_id,
                'name' => $users->get($row->user_id)?->name,
                'email' => $users->get($row->user_id)?->email,
                'posts' => (int) $row->posts,
                'published' => (int) $row->published,
                'failed' => (int) $row->failed,
                'socials' => $socials->get($row->user_id, collect())
                    ->sortByDesc('posts')->pluck('social')->values()->all(),
                'sources' => $sources->get($row->user_id, collect())
                    ->sortByDesc('posts')
                    ->map(fn (object $source): array => [
                        'source' => $source->created_with ?? PostCreatedWith::UNKNOWN,
                        'posts' => (int) $source->posts,
                    ])->values()->all(),
            ])->all(),
        ];
    }

    /** @param Collection<int, Post> $rows */
    private function statusCounts(Collection $rows): array
    {
        $statuses = [];
        foreach (PostStatus::cases() as $status) {
            $statuses['status_'.$status->value] = (int) $rows
                ->filter(fn (Post $row): bool => $row->status === $status)
                ->sum('count');
        }

        return $statuses;
    }
}
