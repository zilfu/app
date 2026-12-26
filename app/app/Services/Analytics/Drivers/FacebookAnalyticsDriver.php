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

class FacebookAnalyticsDriver implements AccountAnalyticsDriver, AnalyticsDriver, DescribesMetrics
{
    use ReportsAnalyticsFailures;

    private const ACCOUNT_METRIC_MAP = [
        'followers_count' => 'followers',
        'fan_count' => 'likes',
    ];

    /**
     * The metrics that need read_insights.
     *
     * Reactions are left out on purpose: the /reactions edge serves them under
     * pages_read_engagement, which every account has.
     */
    private const METRIC_MAP = [
        'post_total_media_view_unique' => 'reach',
        'post_clicks' => 'clicks',
    ];

    /**
     * The counted reaction types, by the field alias each is requested under.
     */
    private const REACTION_METRIC_MAP = [
        'like_reactions' => 'likes',
        'love_reactions' => 'loves',
    ];

    /** @var list<string> */
    private array $insightsMetrics;

    /**
     * The stored keys flagged as deprecated during this run, so the final sweep
     * doesn't overwrite them with a vaguer reason.
     *
     * @var list<string>
     */
    private array $deprecated = [];

    public function __construct(
        private readonly MetricHealthRecorder $health,
    ) {
        $this->insightsMetrics = array_keys(self::METRIC_MAP);
    }

    /**
     * `likes` is declared twice on purpose: at post scope it counts Like
     * reactions, at account scope it is the Page's lifetime fan count.
     */
    public function metricSet(Account $account): MetricSet
    {
        return new MetricSet(
            social: 'facebook',
            metrics: [
                MetricDefinition::post(
                    key: 'reach',
                    label: 'Reach',
                    definition: 'People who saw this post at least once, counted once each however often it appeared.',
                    unit: MetricUnit::People,
                    role: MetricRole::Audience,
                    headline: true,
                ),
                MetricDefinition::post(
                    key: 'likes',
                    label: 'Like reactions',
                    definition: 'Like reactions on this post. Other reactions such as Haha, Wow, Sad, Angry and Care are not included.',
                    unit: MetricUnit::Actions,
                    role: MetricRole::Interaction,
                    headline: true,
                ),
                MetricDefinition::post(
                    key: 'loves',
                    label: 'Love reactions',
                    definition: 'Love reactions on this post, counted separately from Like reactions.',
                    unit: MetricUnit::Actions,
                    role: MetricRole::Interaction,
                ),
                MetricDefinition::post(
                    key: 'comments',
                    label: 'Comments',
                    definition: 'Comments left on this post, including replies to other comments.',
                    unit: MetricUnit::Actions,
                    role: MetricRole::Interaction,
                    headline: true,
                ),
                MetricDefinition::post(
                    key: 'shares',
                    label: 'Shares',
                    definition: 'Times someone shared this post to their own feed or a group.',
                    unit: MetricUnit::Actions,
                    role: MetricRole::Amplification,
                    headline: true,
                ),
                MetricDefinition::post(
                    key: 'clicks',
                    label: 'Clicks',
                    definition: 'Clicks anywhere on this post, including links, photos and See more.',
                    unit: MetricUnit::Actions,
                    role: MetricRole::Click,
                ),
                MetricDefinition::account(
                    key: 'followers',
                    label: 'Followers',
                    definition: 'People following this Page, as of each daily snapshot.',
                    unit: MetricUnit::People,
                    headline: true,
                ),
                MetricDefinition::account(
                    key: 'likes',
                    label: 'Page likes',
                    definition: 'People who have liked this Page. Someone can follow the Page without liking it, so this differs from followers.',
                    unit: MetricUnit::People,
                ),
            ],
            interactions: InteractionsDefinition::components(
                keys: ['likes', 'loves', 'comments', 'shares'],
                label: 'Interactions',
                definition: 'Like reactions, Love reactions, comments and shares added together. Facebook reports no total of its own, and the reactions it does not report — Haha, Wow, Sad, Angry, Care — are left out.',
            ),
            rates: [
                new RateDefinition(
                    key: 'engagement_rate',
                    label: 'Engagement rate',
                    definition: 'Interactions divided by reach — the share of the people who saw the post that did something with it. Because Facebook reach counts people rather than deliveries, this is directly comparable to published benchmarks.',
                    numeratorKey: RateDefinition::INTERACTIONS,
                    denominatorKey: 'reach',
                ),
            ],
        );
    }

    /**
     * Three calls per post, because each needs a different scope: one missing
     * scope must not take down the metrics the others pay for.
     *
     * Missing insight keys are only flagged once every post has been asked,
     * since Meta routinely declines to describe a single one. An outage flags
     * nothing, a refusal does.
     */
    public function fetch(Account $account, Collection $posts): array
    {
        $session = json_decode($account->session, true);
        $token = $session['access_token'];

        $results = [];
        $reported = [];
        $answered = false;
        $refused = false;

        foreach ($posts as $post) {
            $platformId = $post->metadata['platform_id'] ?? null;

            if (! $platformId) {
                continue;
            }

            $metrics = [];

            if ($this->insightsMetrics !== []) {
                try {
                    $insights = Http::get("https://graph.facebook.com/v22.0/{$platformId}/insights", [
                        'metric' => implode(',', $this->insightsMetrics),
                        'access_token' => $token,
                    ])->throw()->json();

                    $answered = true;
                    $metrics = $this->mapInsights($insights, $metrics);
                } catch (\Throwable $e) {
                    if ($this->isTokenRevoked($e)) {
                        $this->disconnectForRevokedToken($account, $e);

                        return $results;
                    }

                    if ($this->isInvalidMetric($e)) {
                        // Meta rejects the whole call when any listed metric is
                        // deprecated, so probe one by one and keep the
                        // survivors for the rest of the run.
                        $metrics = $this->probeInsightsMetrics($account, $platformId, $token, $metrics, $answered);
                    } elseif ($this->isPermissionRefusal($e)) {
                        // The refusal is account-wide, so stop asking for the
                        // rest of the run.
                        $this->flagInsightsUnavailable($account, array_values(self::METRIC_MAP));
                        $this->insightsMetrics = [];
                    } elseif ($this->isObjectRefusal($e)) {
                        Log::warning('Facebook analytics: insights refused for this post', [
                            'account_id' => $account->id,
                            'post_id' => $post->id,
                            'platform_id' => $platformId,
                            'message' => $e->getMessage(),
                        ]);

                        $refused = true;
                    } else {
                        $this->reportFailure($e);
                    }
                }

                // Only the insights call has written to $metrics so far.
                $reported = [...$reported, ...array_keys($metrics)];
            }

            try {
                $engagement = Http::get("https://graph.facebook.com/v22.0/{$platformId}", [
                    'fields' => 'shares,'
                        .'reactions.type(LIKE).limit(0).summary(total_count).as(like_reactions),'
                        .'reactions.type(LOVE).limit(0).summary(total_count).as(love_reactions)',
                    'access_token' => $token,
                ])->throw()->json();

                $metrics['shares'] = $engagement['shares']['count'] ?? 0;

                foreach (self::REACTION_METRIC_MAP as $alias => $key) {
                    $metrics[$key] = $engagement[$alias]['summary']['total_count'] ?? 0;
                }
            } catch (\Throwable $e) {
                if ($this->isTokenRevoked($e)) {
                    $this->disconnectForRevokedToken($account, $e);

                    return $results;
                }

                if ($this->isPermissionRefusal($e)) {
                    Log::warning('Facebook analytics: reactions and shares refused', [
                        'account_id' => $account->id,
                        'post_id' => $post->id,
                        'message' => $e->getMessage(),
                    ]);

                    $this->health->unavailable(
                        $account,
                        ['shares', ...array_values(self::REACTION_METRIC_MAP)],
                        MetricUnavailableReason::PermissionMissing,
                    );
                } else {
                    $this->reportFailure($e);
                }
            }

            try {
                $comments = Http::get("https://graph.facebook.com/v22.0/{$platformId}", [
                    'fields' => 'comments.summary(true).limit(0)',
                    'access_token' => $token,
                ])->throw()->json();

                $metrics['comments'] = $comments['comments']['summary']['total_count'] ?? 0;
            } catch (\Throwable $e) {
                if ($this->isTokenRevoked($e)) {
                    $this->disconnectForRevokedToken($account, $e);

                    return $results;
                }

                // Page tokens older than the pages_read_user_content scope lack
                // it until the page is imported again. Expected, so logged
                // rather than reported.
                if ($this->isMissingPermission($e)) {
                    Log::warning('Facebook analytics: missing pages_read_user_content, comments not collected', [
                        'account_id' => $account->id,
                        'post_id' => $post->id,
                        'message' => $e->getMessage(),
                    ]);

                    $this->health->unavailable($account, ['comments'], MetricUnavailableReason::PermissionMissing);
                } else {
                    $this->reportFailure($e);
                }
            }

            if ($metrics !== []) {
                $results[$post->id] = $metrics;
            }
        }

        if ($answered || $refused) {
            $this->flagInsightsUnavailable($account, array_values(array_diff(
                array_unique(array_values(self::METRIC_MAP)),
                array_unique($reported),
                $this->deprecated,
            )));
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
            $response = Http::get("https://graph.facebook.com/v22.0/{$account->sid}", [
                'fields' => implode(',', array_keys(self::ACCOUNT_METRIC_MAP)),
                'access_token' => $token,
            ])->throw()->json();
        } catch (\Throwable $e) {
            if ($this->isTokenRevoked($e)) {
                $this->disconnectForRevokedToken($account, $e);

                return [];
            }

            $this->reportFailure($e);

            return [];
        }

        $metrics = [];

        foreach (self::ACCOUNT_METRIC_MAP as $field => $key) {
            if (isset($response[$field])) {
                $metrics[$key] = (int) $response[$field];
            }
        }

        return $metrics;
    }

    /**
     * A row without a value is skipped rather than stored as zero, because the
     * caller reads the written keys to know what Meta really reported.
     *
     * @param  array<string, int>  $metrics
     * @return array<string, int>
     */
    private function mapInsights(array $insights, array $metrics): array
    {
        foreach ($insights['data'] ?? [] as $item) {
            if (! isset($item['name'])) {
                continue;
            }

            $key = self::METRIC_MAP[$item['name']] ?? null;
            $value = $item['values'][0]['value'] ?? null;

            if ($key === null || $value === null) {
                continue;
            }

            $metrics[$key] = $value;
        }

        return $metrics;
    }

    /**
     * Record that /insights answered for none of these keys.
     *
     * Without read_insights, Meta returns a 200 with an empty `data` array,
     * which would otherwise read as a measured zero. The reason is never a
     * reconnect, because no connect asks for read_insights.
     *
     * @param  list<string>  $keys
     */
    private function flagInsightsUnavailable(Account $account, array $keys): void
    {
        if ($keys === []) {
            return;
        }

        $this->health->unavailable($account, $keys, MetricUnavailableReason::NotSupported);
    }

    /**
     * Determine if Meta refused the call for want of a permission.
     *
     * Code 10 is the app-level refusal and code 200 the object-level one.
     */
    private function isPermissionRefusal(\Throwable $e): bool
    {
        return $e instanceof RequestException
            && in_array((int) $e->response->json('error.code'), [10, 200], true);
    }

    /**
     * Determine if Meta declined to load the object at all.
     *
     * Code 100 with subcode 33 covers deleted objects and missing permissions
     * alike. It arrives for every post of a refused Page, so it neither marks
     * the post unavailable nor stops insights for the run.
     */
    private function isObjectRefusal(\Throwable $e): bool
    {
        if (! $e instanceof RequestException || $e->response->status() !== 400) {
            return false;
        }

        $error = $e->response->json('error');

        if (! is_array($error)) {
            return false;
        }

        return (int) ($error['error_subcode'] ?? 0) === 33
            || str_contains((string) ($error['message'] ?? ''), 'does not exist');
    }

    /**
     * @param  array<string, int>  $metrics
     * @param  bool  $answered  Set when any single-metric call came back 200,
     *                          which is what tells the caller Meta spoke at all.
     * @return array<string, int>
     */
    private function probeInsightsMetrics(Account $account, string $platformId, string $token, array $metrics, bool &$answered): array
    {
        $valid = [];

        foreach ($this->insightsMetrics as $metric) {
            try {
                $insights = Http::get("https://graph.facebook.com/v22.0/{$platformId}/insights", [
                    'metric' => $metric,
                    'access_token' => $token,
                ])->throw()->json();
            } catch (\Throwable $e) {
                if (! $this->isInvalidMetric($e)) {
                    $this->reportFailure($e);
                }

                continue;
            }

            $valid[] = $metric;
            $answered = true;
            $metrics = $this->mapInsights($insights, $metrics);
        }

        $rejected = array_values(array_diff($this->insightsMetrics, $valid));

        Log::warning('Facebook insights metrics rejected by Meta, continuing without them', [
            'account_id' => $account->id,
            'platform_id' => $platformId,
            'invalid' => $rejected,
            'valid' => $valid,
        ]);

        $lost = $this->lostStoredKeys($rejected, $valid);

        $this->health->unavailable($account, $lost, MetricUnavailableReason::MetricDeprecated);

        $this->deprecated = array_values(array_unique([...$this->deprecated, ...$lost]));

        // When every metric fails, the post is the likelier cause (a video node
        // answers none), so only narrow on a probe that proved something.
        if ($valid !== []) {
            $this->insightsMetrics = $valid;
        }

        return $metrics;
    }

    /**
     * Get the stored keys that a set of rejected Graph metrics actually costs.
     *
     * A key fed by two metrics is only lost when both are rejected.
     *
     * @param  list<string>  $rejected
     * @param  list<string>  $valid
     * @return list<string>
     */
    private function lostStoredKeys(array $rejected, array $valid): array
    {
        $lost = array_map(fn (string $metric): string => self::METRIC_MAP[$metric], $rejected);
        $kept = array_map(fn (string $metric): string => self::METRIC_MAP[$metric], $valid);

        return array_values(array_unique(array_diff($lost, $kept)));
    }

    private function isInvalidMetric(\Throwable $e): bool
    {
        return $e instanceof RequestException
            && (int) $e->response->json('error.code') === 100
            && str_contains((string) $e->response->json('error.message'), 'insights metric');
    }

    private function isMissingPermission(\Throwable $e): bool
    {
        return $e instanceof RequestException
            && (int) $e->response->json('error.code') === 10;
    }

    private function disconnectForRevokedToken(Account $account, \Throwable $e): void
    {
        $account->update(['disconnected_at' => now()]);

        Log::warning('Facebook analytics: access token revoked, account flagged for reconnection', [
            'account_id' => $account->id,
            'body' => mb_substr($e->response->body(), 0, 500),
        ]);
    }
}
