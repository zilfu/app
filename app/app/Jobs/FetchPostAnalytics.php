<?php

namespace App\Jobs;

use App\Contracts\AccountAnalyticsDriver;
use App\Contracts\AnalyticsDriver;
use App\Enums\Analytics\MetricScope;
use App\Enums\PostStatus;
use App\Exceptions\OAuthRefreshException;
use App\Jobs\Middleware\IdentifyUser;
use App\Models\Account;
use App\Models\MetricSnapshot;
use App\Models\Post;
use App\Services\Analytics\AnalyticsManager;
use App\Services\Analytics\Metrics\MetricHealthRecorder;
use App\Services\Analytics\ReportCache;
use App\Services\OAuth\OAuthManager;
use App\Support\BulkJsonUpdate;
use Carbon\Carbon;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Bus;

class FetchPostAnalytics implements ShouldQueue
{
    use Queueable;

    private const LINKEDIN_MEMBER_POSTS_PER_JOB = 5;

    public int $tries = 3;

    /** @var int[] */
    public array $backoff = [60, 300, 900];

    /** @var list<int>|null */
    public ?array $postIds = null;

    /**
     * @param  list<int>|null  $postIds
     */
    public function __construct(public Account $account, ?array $postIds = null)
    {
        $this->postIds = $postIds;
        $this->onQueue('sync');
    }

    /** @return array<int, object> */
    public function middleware(): array
    {
        return [new IdentifyUser($this->account->space?->user_id)];
    }

    /**
     * Accounts that never published are skipped, because refreshing their token
     * could disconnect them for nothing.
     *
     * A disabled platform is checked here too, for the jobs that were already
     * queued.
     */
    public function handle(AnalyticsManager $manager, OAuthManager $oauth): void
    {
        if (! $oauth->isEnabled($this->account->social)) {
            return;
        }

        $hasPublishedPosts = Post::query()
            ->where('account_id', $this->account->id)
            ->where('status', PostStatus::Published)
            ->exists();

        if (! $hasPublishedPosts) {
            return;
        }

        try {
            $oauth->ensureFreshToken($this->account);
        } catch (OAuthRefreshException $e) {
            if (! $e->requiresReconnect) {
                report($e);
            }

            return;
        }

        $driver = $manager->driver($this->account->social);

        $date = $this->snapshotDate();

        if ($this->postIds === null) {
            $accountMetrics = $this->snapshotAccountMetrics($driver, $date);

            $this->recordCollection(array_keys($accountMetrics), MetricScope::Account);

            $this->bustReportCache();
        }

        $postsQuery = Post::query()
            ->where('account_id', $this->account->id)
            ->where('status', PostStatus::Published)
            ->whereNotNull('metadata->platform_id')
            ->withoutStories()
            ->whereNull('platform_unavailable_at')
            ->where('published_at', '>=', now()->subDays(90))
            ->orderByDesc('published_at');

        if ($this->postIds !== null) {
            $postsQuery->whereKey($this->postIds);
        }

        $posts = $postsQuery->get();

        if ($posts->isEmpty()) {
            return;
        }

        if ($this->dispatchLinkedInMemberChunks($posts)) {
            return;
        }

        $analytics = $driver->fetch($this->account, $posts);

        $posts = $posts->keyBy('id');
        $updates = [];
        $snapshots = [];

        foreach ($analytics as $postId => $metrics) {
            $post = $posts->get($postId);

            if (! $post) {
                continue;
            }

            $merged = array_merge($post->analytics ?? [], $metrics);
            $encoded = json_encode($merged, JSON_THROW_ON_ERROR);

            if ($merged !== $post->analytics) {
                $updates[$post->id] = $encoded;
            }

            $snapshots[] = [
                'subject_type' => $post->getMorphClass(),
                'subject_id' => $post->id,
                'date' => $date->toDateString(),
                'metrics' => $encoded,
            ];
        }

        // One query for the whole batch, instead of one per post.
        BulkJsonUpdate::run('posts', 'analytics', $updates, now());

        if ($snapshots !== []) {
            MetricSnapshot::query()->upsert(
                $snapshots,
                ['subject_type', 'subject_id', 'date'],
                ['metrics'],
            );
        }

        $this->recordCollection($this->collectedKeys($analytics), MetricScope::Post);

        $this->bustReportCache();
    }

    /**
     * LinkedIn's member endpoint takes one metric of one post per request, so a
     * busy profile would exceed the job's timeout.
     *
     * Organizations stay in this job, because their driver already batches the
     * posts.
     *
     * @param  Collection<int, Post>  $posts
     */
    private function dispatchLinkedInMemberChunks(Collection $posts): bool
    {
        if ($this->postIds !== null
            || $this->account->social !== 'linkedin'
            || str_starts_with((string) $this->account->sid, 'urn:li:organization:')
            || $posts->count() <= self::LINKEDIN_MEMBER_POSTS_PER_JOB) {
            return false;
        }

        $jobs = $posts
            ->chunk(self::LINKEDIN_MEMBER_POSTS_PER_JOB)
            ->map(fn (Collection $chunk): self => new self(
                $this->account,
                $chunk->pluck('id')->map(fn (mixed $id): int => (int) $id)->all(),
            ))
            ->values()
            ->all();

        Bus::chain($jobs)->onQueue('sync')->dispatch();

        return true;
    }

    /**
     * Record a successful collection: clear the flags of the collected metrics
     * and save the time.
     *
     * An empty list is not a collection, because drivers return one when every
     * call failed. Flags of metrics that weren't collected are kept.
     *
     * @param  list<string>  $keys
     */
    private function recordCollection(array $keys, MetricScope $scope): void
    {
        if ($keys === []) {
            return;
        }

        app(MetricHealthRecorder::class)->collected($this->account, $keys, $scope);

        $this->account->forceFill([$this->stampFor($scope) => now()])->save();
    }

    /**
     * Get the column that stores when this scope was last collected.
     *
     * Each scope has its own, because one can succeed while the other fails.
     */
    private function stampFor(MetricScope $scope): string
    {
        return $scope === MetricScope::Account
            ? 'analytics_account_fetched_at'
            : 'analytics_fetched_at';
    }

    /**
     * Get every post metric this run collected, for any post.
     *
     * @param  array<int, array<string, int|float|string>>  $analytics
     * @return list<string>
     */
    private function collectedKeys(array $analytics): array
    {
        $keys = [];

        foreach ($analytics as $metrics) {
            $keys = [...$keys, ...array_keys($metrics)];
        }

        return array_values(array_unique($keys));
    }

    /**
     * Invalidate every cached analytics report.
     *
     * Called before and after fetching the posts, because an account without
     * recent posts returns early.
     */
    private function bustReportCache(): void
    {
        ReportCache::bust();
    }

    /**
     * Get the day this run's snapshots belong to, in the organization's
     * timezone, like every other figure on the analytics page.
     */
    private function snapshotDate(): Carbon
    {
        $timezone = $this->account->space?->timezone ?? 'UTC';

        return now($timezone)->startOfDay();
    }

    /**
     * Save the account's metrics. The job runs every four hours, so the last
     * run of the day wins.
     *
     * @return array<string, int>
     */
    private function snapshotAccountMetrics(AnalyticsDriver $driver, Carbon $date): array
    {
        if (! $driver instanceof AccountAnalyticsDriver) {
            return [];
        }

        $metrics = $driver->fetchAccountMetrics($this->account);

        if ($metrics === []) {
            return [];
        }

        $this->account->snapshots()->updateOrCreate(
            ['date' => $date],
            ['metrics' => $metrics],
        );

        return $metrics;
    }
}
