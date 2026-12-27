<?php

namespace App\Services\Analytics\Reporting;

use App\Enums\Analytics\CollectionState;
use App\Enums\Analytics\MetricScope;
use App\Enums\Analytics\MetricStatus;
use App\Enums\MediaType;
use App\Models\Account;
use App\Models\Post;
use App\Services\Analytics\AnalyticsManager;
use App\Services\Analytics\Metrics\MetricDefinition;
use App\Services\Analytics\Metrics\MetricSet;
use App\Services\Analytics\ReportCache;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Every post an account published in a range, sorted by the reader's choice of
 * metric.
 *
 * Publish order is sorted and paged in SQL. The other orders depend on the
 * stored JSON of each post, so they are sorted in PHP and only the resulting
 * ids are cached.
 */
class PostList
{
    /** The derived interaction score, sortable like any declared metric. */
    public const SORT_INTERACTIONS = 'interactions';

    public const SORT_PUBLISHED_AT = 'published_at';

    /**
     * Publish order suits every account, including one without collected
     * metrics.
     */
    public const DEFAULT_SORT = self::SORT_PUBLISHED_AT;

    public const DEFAULT_PER_PAGE = 20;

    public const MIN_PER_PAGE = 10;

    public const MAX_PER_PAGE = 100;

    private const EXCERPT_CHARS = 140;

    public function __construct(
        private readonly AnalyticsManager $manager,
        private readonly CollectionStatus $collection,
        private readonly AccountReport $report,
    ) {}

    /**
     * Get the sort keys this account accepts.
     *
     * @return list<string>
     */
    public function sortableKeys(Account $account): array
    {
        return $this->keys($this->manager->metricSet($account));
    }

    /**
     * @return array<string, mixed>
     */
    public function for(
        Account $account,
        Carbon $from,
        Carbon $to,
        string $timezone,
        string $sort = self::DEFAULT_SORT,
        string $direction = 'desc',
        int $perPage = self::DEFAULT_PER_PAGE,
        int $page = 1,
    ): array {
        $from = $from->copy();
        $to = $to->copy();

        $set = $this->manager->metricSet($account);
        $status = $this->collection->for($account, $set);
        $state = $status['state'];

        $sort = $this->sortKey($sort, $set);
        $direction = $direction === 'asc' ? 'asc' : 'desc';
        $perPage = max(self::MIN_PER_PAGE, min(self::MAX_PER_PAGE, $perPage));
        $page = max(1, $page);

        $health = $this->health($account, $set, $state);
        $interactions = $this->interactionsHealth($account, $set, $state, $status['reason']);
        $columns = $this->columns($set, $health);

        [
            'ids' => $ids,
            'total' => $total,
        ] = $this->page($account, $set, $from, $to, $timezone, $sort, $direction, $perPage, $page, $health, $interactions);

        return [
            'contract' => AccountReport::CONTRACT,
            'account' => $this->report->account($account),
            'range' => $this->report->range($from, $to, $timezone),
            'collection' => [...$status, 'state' => $state->value],
            'sort' => [
                'key' => $sort,
                'direction' => $direction,
                'options' => $this->sortOptions($set, $health, $interactions),
            ],
            'columns' => $columns,
            'data' => $this->rows($ids, $set, $columns, $health, $interactions),
            'meta' => [
                'current_page' => $page,
                'last_page' => max(1, (int) ceil($total / $perPage)),
                'per_page' => $perPage,
                'total' => $total,
            ],
        ];
    }

    /**
     * An unknown key fails instead of falling back, so the caller isn't handed
     * data sorted by something else.
     */
    private function sortKey(string $sort, ?MetricSet $set): string
    {
        $keys = $this->keys($set);

        if (! in_array($sort, $keys, true)) {
            throw ValidationException::withMessages([
                'sort' => sprintf('The sort parameter must be one of: %s.', implode(', ', $keys)),
            ]);
        }

        return $sort;
    }

    /**
     * A declared metric stays sortable even when its health says it serves no
     * value.
     *
     * @return list<string>
     */
    private function keys(?MetricSet $set): array
    {
        return array_values(array_unique([
            self::SORT_PUBLISHED_AT,
            self::SORT_INTERACTIONS,
            ...($set?->postKeys() ?? []),
        ]));
    }

    /**
     * Get each declared metric's health, resolved once for the whole page.
     *
     * @return array<string, array{status: MetricStatus, reason: string|null, remedy: string|null}>
     */
    private function health(Account $account, ?MetricSet $set, CollectionState $state): array
    {
        $health = [];

        foreach ($set?->postMetrics() ?? [] as $metric) {
            $health[$metric->key] = $this->collection->forMetric($account, $metric->key, $state, MetricScope::Post);
        }

        return $health;
    }

    /**
     * Get the health of the interaction score, by the same rule as the
     * Interactions KPI.
     *
     * @return array{status: MetricStatus, reason: string|null, remedy: string|null}
     */
    private function interactionsHealth(Account $account, ?MetricSet $set, CollectionState $state, ?string $reason): array
    {
        if ($set === null) {
            return ['status' => MetricStatus::Unavailable, 'reason' => $reason, 'remedy' => null];
        }

        return $this->report->worstHealth($account, $set->interactionsHealthKeys(), $state);
    }

    /**
     * Get the declared post metrics in catalogue order, each with its own
     * health.
     *
     * @param  array<string, array{status: MetricStatus, reason: string|null, remedy: string|null}>  $health
     * @return list<array{key: string, label: string, definition: string, unit: string, headline: bool, status: string, reason: string|null}>
     */
    private function columns(?MetricSet $set, array $health): array
    {
        return array_map(fn (MetricDefinition $metric): array => [
            'key' => $metric->key,
            'label' => $metric->label,
            'definition' => $metric->definition,
            'unit' => $metric->unit->value,
            'headline' => $metric->headline,
            'status' => $health[$metric->key]['status']->value,
            'reason' => $health[$metric->key]['reason'],
        ], $set?->postMetrics() ?? []);
    }

    /**
     * @param  array<string, array{status: MetricStatus, reason: string|null, remedy: string|null}>  $health
     * @param  array{status: MetricStatus, reason: string|null, remedy: string|null}  $interactions
     * @return list<array{key: string, label: string, sortable: bool, reason: string|null}>
     */
    private function sortOptions(?MetricSet $set, array $health, array $interactions): array
    {
        $options = [
            [
                'key' => self::SORT_PUBLISHED_AT,
                'label' => 'Published',
                'sortable' => true,
                'reason' => null,
            ],
            [
                'key' => self::SORT_INTERACTIONS,
                'label' => $set?->interactions->label ?? 'Interactions',
                'sortable' => $interactions['status']->servesValue(),
                'reason' => $interactions['reason'],
            ],
        ];

        foreach ($set?->postMetrics() ?? [] as $metric) {
            $options[] = [
                'key' => $metric->key,
                'label' => $metric->label,
                'sortable' => $health[$metric->key]['status']->servesValue(),
                'reason' => $health[$metric->key]['reason'],
            ];
        }

        return $options;
    }

    /**
     * Get the ids on the requested page, and how many posts the range holds.
     *
     * @param  array<string, array{status: MetricStatus, reason: string|null, remedy: string|null}>  $health
     * @param  array{status: MetricStatus, reason: string|null, remedy: string|null}  $interactions
     * @return array{ids: list<int>, total: int}
     */
    private function page(
        Account $account,
        ?MetricSet $set,
        Carbon $from,
        Carbon $to,
        string $timezone,
        string $sort,
        string $direction,
        int $perPage,
        int $page,
        array $health,
        array $interactions,
    ): array {
        if ($set === null) {
            return ['ids' => [], 'total' => 0];
        }

        if ($sort === self::SORT_PUBLISHED_AT) {
            return $this->pagedInSql($account, $from, $to, $direction, $perPage, $page);
        }

        $ordered = $this->listable(
            $account,
            $from,
            $to,
            $this->cachedOrdering($account, $set, $from, $to, $timezone, $sort, $direction, $health, $interactions),
        );

        return [
            'ids' => array_values(array_slice($ordered, ($page - 1) * $perPage, $perPage)),
            'total' => count($ordered),
        ];
    }

    /**
     * Narrow a cached order to the posts that still exist, because deleting a
     * post doesn't invalidate the cache.
     *
     * @param  list<int>  $ordered
     * @return list<int>
     */
    private function listable(Account $account, Carbon $from, Carbon $to, array $ordered): array
    {
        if ($ordered === []) {
            return [];
        }

        $live = array_flip($this->candidates($account, $from, $to)->pluck('id')->all());

        return array_values(array_filter(
            $ordered,
            fn (int $id): bool => isset($live[$id]),
        ));
    }

    /**
     * Sort and page by publish time in the database.
     *
     * The descending id breaks ties the same way tiebreak() does, so paging
     * never repeats or skips a post.
     *
     * @return array{ids: list<int>, total: int}
     */
    private function pagedInSql(Account $account, Carbon $from, Carbon $to, string $direction, int $perPage, int $page): array
    {
        $candidates = $this->candidates($account, $from, $to);

        /** @var list<int> $ids */
        $ids = $candidates
            ->clone()
            ->orderBy('published_at', $direction)
            ->orderByDesc('id')
            ->forPage($page, $perPage)
            ->pluck('id')
            ->all();

        return ['ids' => $ids, 'total' => $candidates->count()];
    }

    /**
     * Get a derived order, cached whole and sliced per page.
     *
     * Only the ids are cached: the returned page is always loaded fresh. The
     * key follows the same rules as AccountReport::reportKey().
     *
     * @param  array<string, array{status: MetricStatus, reason: string|null, remedy: string|null}>  $health
     * @param  array{status: MetricStatus, reason: string|null, remedy: string|null}  $interactions
     * @return list<int>
     */
    private function cachedOrdering(
        Account $account,
        MetricSet $set,
        Carbon $from,
        Carbon $to,
        string $timezone,
        string $sort,
        string $direction,
        array $health,
        array $interactions,
    ): array {
        $key = sprintf(
            'analytics:posts:%s:%s:%d:%s_%s:%s:%s:%s',
            AccountReport::CONTRACT,
            ReportCache::generation(),
            $account->id,
            $from->toDateString(),
            $to->toDateString(),
            $timezone,
            $sort,
            $direction,
        );

        return Cache::remember(
            $key,
            now()->addHours(ReportCache::TTL_HOURS),
            fn (): array => $this->ordered($account, $set, $from, $to, $sort, $direction, $health, $interactions),
        );
    }

    /**
     * Get the ids of the range's eligible posts in the requested order.
     *
     * This reads the whole range, so the caller caches the result.
     *
     * @param  array<string, array{status: MetricStatus, reason: string|null, remedy: string|null}>  $health
     * @param  array{status: MetricStatus, reason: string|null, remedy: string|null}  $interactions
     * @return list<int>
     */
    private function ordered(
        Account $account,
        MetricSet $set,
        Carbon $from,
        Carbon $to,
        string $sort,
        string $direction,
        array $health,
        array $interactions,
    ): array {
        $posts = $this->candidates($account, $from, $to)->get(['id', 'published_at', 'analytics']);

        $values = [];

        foreach ($posts as $post) {
            $values[$post->id] = $this->sortValue($post, $set, $sort, $health, $interactions);
        }

        /** @var list<int> $ids */
        $ids = $posts
            ->sort(function (Post $a, Post $b) use ($values, $direction): int {
                $order = $values[$a->id] <=> $values[$b->id];

                if ($direction === 'desc') {
                    $order = -$order;
                }

                return $order !== 0 ? $order : $this->tiebreak($a, $b);
            })
            ->pluck('id')
            ->values()
            ->all();

        return $ids;
    }

    /**
     * The query both paths share, so they always agree on which posts exist.
     *
     * @return Builder<Post>
     */
    private function candidates(Account $account, Carbon $from, Carbon $to): Builder
    {
        return Post::query()
            ->where('account_id', $account->id)
            ->analyticsEligible()
            ->publishedBetween($from, $to);
    }

    /**
     * Get the value a post is sorted by. A metric that can't be trusted is null
     * on every row.
     *
     * Production sorts by publish time in SQL. That branch stays because the
     * tests compare the two.
     *
     * @param  array<string, array{status: MetricStatus, reason: string|null, remedy: string|null}>  $health
     * @param  array{status: MetricStatus, reason: string|null, remedy: string|null}  $interactions
     */
    private function sortValue(Post $post, MetricSet $set, string $sort, array $health, array $interactions): ?int
    {
        if ($sort === self::SORT_PUBLISHED_AT) {
            return $post->published_at?->getTimestamp() ?? 0;
        }

        if ($sort === self::SORT_INTERACTIONS) {
            return $interactions['status']->servesValue() ? $set->interactionsFor($post->analytics) : null;
        }

        return $health[$sort]['status']->servesValue() ? $set->value($sort, $post->analytics) : null;
    }

    /**
     * Break ties by newest first, then by id, so paging never repeats or skips
     * a post.
     */
    private function tiebreak(Post $a, Post $b): int
    {
        $order = ($b->published_at?->getTimestamp() ?? 0) <=> ($a->published_at?->getTimestamp() ?? 0);

        return $order !== 0 ? $order : $b->id <=> $a->id;
    }

    /**
     * Get the first file's URL, unless it can't be shown as a picture.
     */
    private function thumbnail(Post $post): ?string
    {
        $media = $post->media->first();

        return $media?->type === MediaType::Document ? null : $media?->url;
    }

    /**
     * Get the page's posts as rows, in the order of the given ids.
     *
     * @param  list<int>  $ids
     * @param  list<array{key: string, label: string, definition: string, unit: string, headline: bool, status: string, reason: string|null}>  $columns
     * @param  array<string, array{status: MetricStatus, reason: string|null, remedy: string|null}>  $health
     * @param  array{status: MetricStatus, reason: string|null, remedy: string|null}  $interactions
     * @return list<array<string, mixed>>
     */
    private function rows(array $ids, ?MetricSet $set, array $columns, array $health, array $interactions): array
    {
        if ($ids === [] || $set === null) {
            return [];
        }

        $posts = Post::query()
            ->whereIn('id', $ids)
            ->with(['account', 'media'])
            ->get()
            ->keyBy('id');

        $serves = $interactions['status']->servesValue();
        $rows = [];

        foreach ($ids as $id) {
            $post = $posts->get($id);

            if ($post === null) {
                continue;
            }

            $rows[] = [
                'post_id' => $post->id,
                'published_at' => $post->published_at?->toIso8601String(),
                'permalink' => $post->metadata['permalink'] ?? null,
                'imported' => isset($post->metadata['imported_at']),
                'excerpt' => Str::limit((string) $post->content, self::EXCERPT_CHARS),
                'thumbnail' => $this->thumbnail($post),
                'metrics' => $this->metrics($post, $set, $columns, $health),
                'interactions' => [
                    'total' => $serves ? $set->interactionsFor($post->analytics) : null,
                    'source' => $set->scoredSource($post->analytics),
                    'components' => $serves ? $set->interactionComponents($post->analytics) : null,
                    'status' => $interactions['status']->value,
                    'reason' => $interactions['reason'],
                ],
            ];
        }

        return $rows;
    }

    /**
     * Get one entry per column, even without a value, so the table never has to
     * guess why a cell is blank.
     *
     * @param  list<array{key: string, label: string, definition: string, unit: string, headline: bool, status: string, reason: string|null}>  $columns
     * @param  array<string, array{status: MetricStatus, reason: string|null, remedy: string|null}>  $health
     * @return array<string, array{value: int|null, status: string, reason: string|null}>
     */
    private function metrics(Post $post, MetricSet $set, array $columns, array $health): array
    {
        $metrics = [];

        foreach ($columns as $column) {
            $key = $column['key'];

            $metrics[$key] = [
                'value' => $health[$key]['status']->servesValue() ? $set->value($key, $post->analytics) : null,
                'status' => $column['status'],
                'reason' => $column['reason'],
            ];
        }

        return $metrics;
    }
}
