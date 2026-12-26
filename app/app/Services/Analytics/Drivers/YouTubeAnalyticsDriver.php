<?php

namespace App\Services\Analytics\Drivers;

use App\Contracts\AccountAnalyticsDriver;
use App\Contracts\AnalyticsDriver;
use App\Contracts\DescribesMetrics;
use App\Enums\Analytics\MetricAccumulation;
use App\Enums\Analytics\MetricRole;
use App\Enums\Analytics\MetricScope;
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

/**
 * YouTube analytics from the Data API alone.
 *
 * Watch time, impressions, retention and the like need the YouTube Analytics
 * API scope, which Zilfu doesn't request, so none of them is declared.
 */
class YouTubeAnalyticsDriver implements AccountAnalyticsDriver, AnalyticsDriver, DescribesMetrics
{
    use ReportsAnalyticsFailures;

    /**
     * YouTube's video statistics, mapped to Zilfu's canonical names.
     *
     * favoriteCount is always zero and dislikeCount is owner-only, so both are
     * left out.
     */
    private const METRIC_MAP = [
        'viewCount' => 'views',
        'likeCount' => 'likes',
        'commentCount' => 'comments',
    ];

    /**
     * The channel statistics. `viewCount` becomes `channel_views` because the
     * post catalogue already owns `views`.
     */
    private const ACCOUNT_METRIC_MAP = [
        'subscriberCount' => 'subscribers',
        'viewCount' => 'channel_views',
        'videoCount' => 'videos',
    ];

    /**
     * Google reasons that clear on their own by the next run.
     *
     * They arrive as a 403, the same status as a withdrawn permission.
     *
     * @var list<string>
     */
    private const TRANSIENT_REASON_CODES = [
        'quotaExceeded',
        'rateLimitExceeded',
        'userRateLimitExceeded',
        'dailyLimitExceeded',
        'backendError',
    ];

    /**
     * Google reasons that mean the token can't read statistics until the user
     * reconnects.
     *
     * @var list<string>
     */
    private const SCOPE_REFUSAL_REASON_CODES = [
        'insufficientPermissions',
        'authorizationRequired',
        'forbidden',
    ];

    /**
     * The number of video ids sent in one `videos.list` call. A call costs one
     * quota unit however many ids it carries.
     */
    private const ID_CHUNK = 50;

    public function __construct(private readonly MetricHealthRecorder $health) {}

    /**
     * `views` is not stored as `reach`, because a view is a play and reach
     * counts people.
     */
    public function metricSet(Account $account): MetricSet
    {
        return new MetricSet(
            social: 'youtube',
            metrics: [
                MetricDefinition::post(
                    key: 'views',
                    label: 'Views',
                    definition: 'Times this video was played. The same person watching twice counts twice, so this is not a count of people.',
                    unit: MetricUnit::Events,
                    role: MetricRole::Audience,
                    headline: true,
                    accumulation: MetricAccumulation::Cumulative,
                ),
                MetricDefinition::post(
                    key: 'likes',
                    label: 'Likes',
                    definition: 'Accounts that liked this video.',
                    unit: MetricUnit::Actions,
                    role: MetricRole::Interaction,
                    headline: true,
                    accumulation: MetricAccumulation::Cumulative,
                ),
                MetricDefinition::post(
                    key: 'comments',
                    label: 'Comments',
                    definition: 'Comments left on this video. A video with comments turned off reports nothing rather than zero.',
                    unit: MetricUnit::Actions,
                    role: MetricRole::Interaction,
                    headline: true,
                    accumulation: MetricAccumulation::Cumulative,
                ),
                MetricDefinition::account(
                    key: 'subscribers',
                    label: 'Subscribers',
                    definition: 'Accounts subscribed to this channel, as of each daily snapshot. A channel that hides its subscriber count reports nothing here.',
                    unit: MetricUnit::People,
                    headline: true,
                ),
                MetricDefinition::account(
                    key: 'channel_views',
                    label: 'Channel views',
                    definition: 'Times any video on this channel was played, counted over the life of the channel and including anything published outside Zilfu.',
                    unit: MetricUnit::Events,
                    role: MetricRole::Audience,
                    accumulation: MetricAccumulation::Cumulative,
                ),
                MetricDefinition::account(
                    key: 'videos',
                    label: 'Videos',
                    definition: 'Public videos on this channel, including anything published outside Zilfu.',
                    unit: MetricUnit::Count,
                ),
            ],
            interactions: InteractionsDefinition::components(
                keys: ['likes', 'comments'],
                label: 'Interactions',
                definition: 'Likes and comments added together. YouTube reports no total of its own, so this is summed from the parts.',
            ),
            rates: [
                new RateDefinition(
                    key: 'engagement_rate',
                    label: 'Engagement rate',
                    definition: 'Interactions divided by views — the share of times this video was played that ended in someone interacting with it. Because YouTube views count plays rather than people, this reads lower than published benchmarks.',
                    numeratorKey: RateDefinition::INTERACTIONS,
                    denominatorKey: 'views',
                ),
            ],
        );
    }

    /**
     * Collect the statistics of every post whose `platform_id` names a video.
     *
     * A field is only written when YouTube sent it, since hidden likes and
     * disabled comments are omitted and a stored zero would never be corrected.
     *
     * @return array<int, array<string, int>>
     */
    public function fetch(Account $account, Collection $posts): array
    {
        $token = $this->tokenFor($account);

        if ($token === null) {
            return [];
        }

        /**
         * Two posts can name the same video, after a retried publish for
         * example.
         *
         * @var array<string, array<int, int>>
         */
        $postIdsByVideoId = [];

        foreach ($posts as $post) {
            $platformId = $post->metadata['platform_id'] ?? null;

            if (! filled($platformId)) {
                continue;
            }

            $postIdsByVideoId[$platformId][] = $post->id;
        }

        if ($postIdsByVideoId === []) {
            return [];
        }

        $results = [];

        foreach (array_chunk(array_keys($postIdsByVideoId), self::ID_CHUNK) as $chunk) {
            try {
                $response = Http::withToken($token)
                    ->get('https://www.googleapis.com/youtube/v3/videos', [
                        'part' => 'statistics',
                        'id' => implode(',', $chunk),
                    ])
                    ->throw()
                    ->json();
            } catch (\Throwable $e) {
                $verdict = $this->classify($e);

                if ($verdict === 'permission') {
                    $this->flagScopeRefusal($account, $e);

                    return $results;
                }

                if ($verdict === 'transient') {
                    Log::warning('YouTube analytics: video statistics temporarily refused, chunk skipped', [
                        'account_id' => $account->id,
                        'reason' => $this->reasonCode($e),
                    ]);

                    continue;
                }

                $this->reportFailure($e);

                continue;
            }

            foreach ($response['items'] ?? [] as $item) {
                $postIds = $postIdsByVideoId[$item['id'] ?? ''] ?? [];

                if ($postIds === []) {
                    continue;
                }

                $statistics = $item['statistics'] ?? [];
                $metrics = [];

                /**
                 * A key one video omits says nothing about the account, so
                 * nothing is flagged here.
                 */
                foreach (self::METRIC_MAP as $field => $key) {
                    if (isset($statistics[$field])) {
                        $metrics[$key] = (int) $statistics[$field];
                    }
                }

                if ($metrics !== []) {
                    foreach ($postIds as $postId) {
                        $results[$postId] = $metrics;
                    }
                }
            }
        }

        return $results;
    }

    /**
     * Collect the channel's own statistics.
     *
     * A channel can hide its subscriber count, which YouTube may report as 0.
     * The metric is then recorded as NotSupported, because no reconnect can
     * bring it back.
     *
     * @return array<string, int>
     */
    public function fetchAccountMetrics(Account $account): array
    {
        $token = $this->tokenFor($account);

        if ($token === null) {
            return [];
        }

        try {
            $response = Http::withToken($token)
                ->get('https://www.googleapis.com/youtube/v3/channels', [
                    'part' => 'statistics',
                    'mine' => 'true',
                ])
                ->throw()
                ->json();
        } catch (\Throwable $e) {
            $verdict = $this->classify($e);

            if ($verdict === 'permission') {
                $this->flagScopeRefusal($account, $e, MetricScope::Account);

                return [];
            }

            if ($verdict === 'transient') {
                Log::warning('YouTube analytics: channel statistics temporarily refused', [
                    'account_id' => $account->id,
                    'reason' => $this->reasonCode($e),
                ]);

                return [];
            }

            $this->reportFailure($e);

            return [];
        }

        $statistics = $response['items'][0]['statistics'] ?? [];

        $hidden = filter_var($statistics['hiddenSubscriberCount'] ?? false, FILTER_VALIDATE_BOOL);

        $metrics = [];

        foreach (self::ACCOUNT_METRIC_MAP as $field => $key) {
            if ($key === 'subscribers' && $hidden) {
                continue;
            }

            if (isset($statistics[$field])) {
                $metrics[$key] = (int) $statistics[$field];
            }
        }

        if ($hidden) {
            $this->health->unavailable(
                $account,
                ['subscribers'],
                MetricUnavailableReason::NotSupported,
                MetricScope::Account,
            );
        }

        return $metrics;
    }

    /**
     * Classify what a failed call means for the account.
     *
     * `permission` aborts the run, `transient` is only logged, and anything
     * else is reported.
     */
    private function classify(\Throwable $e): string
    {
        if (! $e instanceof RequestException) {
            return 'unknown';
        }

        $reason = $this->reasonCode($e);

        if ($e->response->status() === 401 || ($reason !== null && in_array($reason, self::SCOPE_REFUSAL_REASON_CODES, true))) {
            return 'permission';
        }

        if ($reason !== null && in_array($reason, self::TRANSIENT_REASON_CODES, true)) {
            return 'transient';
        }

        return 'unknown';
    }

    /**
     * Get Google's own reason for a failure, such as `quotaExceeded`.
     */
    private function reasonCode(\Throwable $e): ?string
    {
        if (! $e instanceof RequestException) {
            return null;
        }

        $reason = $e->response->json('error.errors.0.reason');

        return is_string($reason) ? $reason : null;
    }

    /**
     * Record that the token can't read this scope's statistics.
     *
     * One call carries every metric in a scope, so all of them are flagged.
     */
    private function flagScopeRefusal(Account $account, \Throwable $e, MetricScope $scope = MetricScope::Post): void
    {
        $set = $this->metricSet($account);

        Log::warning('YouTube analytics: token cannot read statistics, aborting fetch', [
            'account_id' => $account->id,
            'scope' => $scope->value,
            'status' => $e instanceof RequestException ? $e->response->status() : null,
            'reason' => $this->reasonCode($e),
        ]);

        $this->health->unavailable(
            $account,
            $scope === MetricScope::Account ? $set->accountKeys() : $set->postKeys(),
            MetricUnavailableReason::PermissionMissing,
            $scope,
        );
    }

    private function tokenFor(Account $account): ?string
    {
        $session = json_decode((string) $account->session, true);

        $token = is_array($session) ? ($session['access_token'] ?? null) : null;

        return is_string($token) && $token !== '' ? $token : null;
    }
}
