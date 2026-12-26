<?php

namespace App\Services\Analytics\Drivers;

use App\Contracts\AccountAnalyticsDriver;
use App\Contracts\AnalyticsDriver;
use App\Contracts\DescribesMetrics;
use App\Enums\Analytics\MetricRole;
use App\Enums\Analytics\MetricUnavailableReason;
use App\Enums\Analytics\MetricUnit;
use App\Models\Account;
use App\Services\Analytics\Metrics\InteractionsDefinition;
use App\Services\Analytics\Metrics\MetricDefinition;
use App\Services\Analytics\Metrics\MetricHealthRecorder;
use App\Services\Analytics\Metrics\MetricSet;
use App\Services\Analytics\Metrics\RateDefinition;
use App\Services\Analytics\ReportsAnalyticsFailures;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class XAnalyticsDriver implements AccountAnalyticsDriver, AnalyticsDriver, DescribesMetrics
{
    use ReportsAnalyticsFailures;

    private const ACCOUNT_METRIC_MAP = [
        'followers_count' => 'followers',
        'following_count' => 'following',
        'tweet_count' => 'posts',
    ];

    private const METRIC_MAP = [
        'impression_count' => 'impressions',
        'like_count' => 'likes',
        'reply_count' => 'replies',
        'retweet_count' => 'reposts',
        'quote_count' => 'quotes',
        'bookmark_count' => 'bookmarks',
    ];

    public function __construct(private readonly MetricHealthRecorder $health) {}

    /**
     * Declared in full even while X is switched off, so the page can still
     * describe the last stored values.
     */
    public function metricSet(Account $account): MetricSet
    {
        return new MetricSet(
            social: 'x',
            metrics: [
                MetricDefinition::post(
                    key: 'impressions',
                    label: 'Impressions',
                    definition: 'Times this post was shown on a screen. The same person seeing it twice counts twice, so this is not a count of people.',
                    unit: MetricUnit::Events,
                    role: MetricRole::Audience,
                    headline: true,
                ),
                MetricDefinition::post(
                    key: 'likes',
                    label: 'Likes',
                    definition: 'Accounts that liked this post.',
                    unit: MetricUnit::Actions,
                    role: MetricRole::Interaction,
                    headline: true,
                ),
                MetricDefinition::post(
                    key: 'replies',
                    label: 'Replies',
                    definition: 'Replies left on this post, including replies to other replies.',
                    unit: MetricUnit::Actions,
                    role: MetricRole::Interaction,
                    headline: true,
                ),
                MetricDefinition::post(
                    key: 'reposts',
                    label: 'Reposts',
                    definition: 'Times this post was reposted as-is. Reposts with added commentary are counted separately under Quotes.',
                    unit: MetricUnit::Actions,
                    role: MetricRole::Amplification,
                    headline: true,
                ),
                MetricDefinition::post(
                    key: 'quotes',
                    label: 'Quotes',
                    definition: 'Times someone reposted this post with their own commentary added.',
                    unit: MetricUnit::Actions,
                    role: MetricRole::Amplification,
                ),
                MetricDefinition::post(
                    key: 'bookmarks',
                    label: 'Bookmarks',
                    definition: 'Times this post was saved to a private bookmark list. Nobody else sees a bookmark, so it is private interest rather than public engagement.',
                    unit: MetricUnit::Actions,
                    role: MetricRole::Interaction,
                ),
                MetricDefinition::account(
                    key: 'followers',
                    label: 'Followers',
                    definition: 'Accounts following this profile, as of each daily snapshot.',
                    unit: MetricUnit::People,
                    headline: true,
                ),
                MetricDefinition::account(
                    key: 'following',
                    label: 'Following',
                    definition: 'Accounts this profile follows.',
                    unit: MetricUnit::People,
                ),
                MetricDefinition::account(
                    key: 'posts',
                    label: 'Posts',
                    definition: 'Total posts on this profile, including anything published outside Zilfu.',
                    unit: MetricUnit::Count,
                ),
            ],
            interactions: InteractionsDefinition::components(
                keys: ['likes', 'replies', 'reposts', 'quotes', 'bookmarks'],
                label: 'Interactions',
                definition: 'Likes, replies, reposts, quotes and bookmarks added together. X reports no total of its own, so this is summed from the parts.',
            ),
            rates: [
                new RateDefinition(
                    key: 'engagement_rate',
                    label: 'Engagement rate',
                    definition: 'Interactions divided by impressions — the share of times this post was shown that ended in someone interacting with it. Because X impressions count deliveries rather than people, this reads lower than published benchmarks.',
                    numeratorKey: RateDefinition::INTERACTIONS,
                    denominatorKey: 'impressions',
                ),
            ],
        );
    }

    /**
     * Metrics the run fails to bring back are recorded, because a refused
     * metric and a real zero look the same once stored.
     *
     * A 403 aborts the run, since X ties the elevated metrics to the app's
     * access level. Rate limits and other failures are skipped without a flag.
     */
    public function fetch(Account $account, Collection $posts): array
    {
        $session = json_decode($account->session, true);
        $token = $session['access_token'];

        $byPlatformId = $posts
            ->filter(fn ($post) => ! empty($post->metadata['platform_id'] ?? null))
            ->keyBy(fn ($post) => $post->metadata['platform_id']);

        if ($byPlatformId->isEmpty()) {
            return [];
        }

        $results = [];
        $supplied = [];
        $abandoned = false;

        foreach ($byPlatformId->keys()->chunk(100) as $chunk) {
            try {
                $response = Http::withToken($token)
                    ->get('https://api.x.com/2/tweets', [
                        'ids' => $chunk->implode(','),
                        'tweet.fields' => 'public_metrics,non_public_metrics,organic_metrics',
                    ])
                    ->throw()
                    ->json();
            } catch (\Throwable $e) {
                if ($this->isAccessDenied($e)) {
                    $missing = $this->undeliveredKeys($account, $supplied);

                    Log::warning('X analytics: metric fields refused by the API, aborting account fetch', [
                        'account_id' => $account->id,
                        'status' => $e->response->status(),
                        'metrics' => $missing,
                        'body' => mb_substr($e->response->body(), 0, 500),
                    ]);

                    $this->health->unavailable($account, $missing, MetricUnavailableReason::NotSupported);

                    return $results;
                }

                $this->reportFailure($e);

                $abandoned = true;

                continue;
            }

            foreach ($response['data'] ?? [] as $tweet) {
                $post = $byPlatformId->get($tweet['id']);

                if (! $post) {
                    continue;
                }

                $metrics = array_merge(
                    $tweet['public_metrics'] ?? [],
                    $tweet['non_public_metrics'] ?? [],
                    $tweet['organic_metrics'] ?? [],
                );

                $mapped = [];

                foreach ($metrics as $name => $value) {
                    $key = self::METRIC_MAP[$name] ?? null;

                    if (! $key) {
                        continue;
                    }

                    $mapped[$key] = (int) $value;
                }

                if ($mapped !== []) {
                    $results[$post->id] = $mapped;
                    $supplied = [...$supplied, ...array_keys($mapped)];
                }
            }
        }

        if (! $abandoned) {
            $this->flagOmittedMetrics($account, $supplied);
        }

        return $results;
    }

    public function fetchAccountMetrics(Account $account): array
    {
        $session = json_decode((string) $account->session, true);
        $token = $session['access_token'] ?? null;

        if (! $token) {
            return [];
        }

        try {
            $response = Http::withToken($token)
                ->get('https://api.x.com/2/users/me', [
                    'user.fields' => 'public_metrics',
                ])
                ->throw()
                ->json();
        } catch (\Throwable $e) {
            $this->reportFailure($e);

            return [];
        }

        $publicMetrics = $response['data']['public_metrics'] ?? [];

        $metrics = [];

        foreach (self::ACCOUNT_METRIC_MAP as $field => $key) {
            if (isset($publicMetrics[$field])) {
                $metrics[$key] = (int) $publicMetrics[$field];
            }
        }

        return $metrics;
    }

    /**
     * Record the metrics that a successful run never delivered.
     *
     * X answers 200 and silently omits the fields the app's access level
     * doesn't cover. Only a key missing from every post was withheld, and a run
     * that returned no posts proves nothing.
     *
     * @param  list<string>  $supplied
     */
    private function flagOmittedMetrics(Account $account, array $supplied): void
    {
        if ($supplied === []) {
            return;
        }

        $missing = $this->undeliveredKeys($account, $supplied);

        if ($missing === []) {
            return;
        }

        Log::warning('X analytics: metrics omitted from every tweet in the run, recorded as unavailable', [
            'account_id' => $account->id,
            'metrics' => $missing,
        ]);

        $this->health->unavailable($account, $missing, MetricUnavailableReason::NotSupported);
    }

    /**
     * Get the declared post metrics that this run did not deliver.
     *
     * @param  list<string>  $supplied
     * @return list<string>
     */
    private function undeliveredKeys(Account $account, array $supplied): array
    {
        return array_values(array_diff($this->metricSet($account)->postKeys(), $supplied));
    }

    /**
     * Determine if X refused the request outright rather than failing
     * transiently.
     *
     * Always recorded as NotSupported: the elevated fields depend on the
     * developer app's access level, so reconnecting the account wouldn't help.
     */
    private function isAccessDenied(\Throwable $e): bool
    {
        return $e instanceof RequestException && $e->response->status() === 403;
    }
}
