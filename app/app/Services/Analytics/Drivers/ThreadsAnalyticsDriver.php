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

class ThreadsAnalyticsDriver implements AccountAnalyticsDriver, AnalyticsDriver, DescribesMetrics
{
    use ReportsAnalyticsFailures;

    /**
     * Threads already uses Zilfu's canonical names, so these double as the
     * stored keys.
     *
     * @var list<string>
     */
    private const POST_METRICS = [
        'views',
        'likes',
        'replies',
        'reposts',
        'quotes',
        'shares',
    ];

    /**
     * The metrics still worth asking for, narrowed when Meta rejects one of
     * them.
     *
     * @var list<string>
     */
    private array $insightsMetrics;

    public function __construct(private readonly MetricHealthRecorder $health)
    {
        $this->insightsMetrics = self::POST_METRICS;
    }

    /**
     * Reposts, quotes and shares (sends outside Threads) are separate metrics,
     * and all three count as interactions.
     */
    public function metricSet(Account $account): MetricSet
    {
        return new MetricSet(
            social: 'threads',
            metrics: [
                MetricDefinition::post(
                    key: 'views',
                    label: 'Views',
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
                    key: 'shares',
                    label: 'Shares',
                    definition: 'Times this post was sent somewhere outside Threads, such as a copied link or a send to another app.',
                    unit: MetricUnit::Actions,
                    role: MetricRole::Amplification,
                ),
                MetricDefinition::account(
                    key: 'followers',
                    label: 'Followers',
                    definition: 'Accounts following this profile, as of each daily snapshot.',
                    unit: MetricUnit::People,
                    headline: true,
                ),
            ],
            interactions: InteractionsDefinition::components(
                keys: ['likes', 'replies', 'reposts', 'quotes', 'shares'],
                label: 'Interactions',
                definition: 'Likes, replies, reposts, quotes and shares added together. Threads reports no total of its own, so this is summed from the parts.',
            ),
            rates: [
                new RateDefinition(
                    key: 'engagement_rate',
                    label: 'Engagement rate',
                    definition: 'Interactions divided by views — the share of times this post was shown that ended in someone interacting with it. Because Threads views count deliveries rather than people, this reads lower than published benchmarks.',
                    numeratorKey: RateDefinition::INTERACTIONS,
                    denominatorKey: 'views',
                ),
            ],
        );
    }

    /**
     * One insights call carries every post metric, so a failure is classified
     * before the post is abandoned:
     *
     * - Revoked token: the account is flagged for reconnection and the run
     *   aborts.
     * - Missing permission: every post metric is flagged and the run aborts.
     * - Deleted post: the post is flagged and skipped.
     * - Rejected metric: probed one at a time, and only the lost keys are
     *   flagged.
     * - Anything else is skipped without a flag, because the next run clears
     *   it.
     */
    public function fetch(Account $account, Collection $posts): array
    {
        $session = json_decode($account->session, true);
        $token = $session['access_token'];

        $results = [];

        foreach ($posts as $post) {
            $platformId = $post->metadata['platform_id'] ?? null;

            if (! $platformId) {
                continue;
            }

            if ($this->insightsMetrics === []) {
                break;
            }

            try {
                $response = Http::get("https://graph.threads.net/v1.0/{$platformId}/insights", [
                    'metric' => implode(',', $this->insightsMetrics),
                    'access_token' => $token,
                ])->throw()->json();

                $metrics = $this->readInsights($response ?? []);

                if ($metrics !== []) {
                    $results[$post->id] = $metrics;
                }
            } catch (\Throwable $e) {
                if ($this->isTokenRevoked($e)) {
                    $account->update(['disconnected_at' => now()]);

                    Log::warning('Threads analytics: access token revoked, account flagged for reconnection', [
                        'account_id' => $account->id,
                        'body' => mb_substr($e->response->body(), 0, 500),
                    ]);

                    return $results;
                }

                if ($this->isPermissionError($e)) {
                    Log::warning('Threads analytics: token missing threads_manage_insights, aborting account fetch', [
                        'account_id' => $account->id,
                        'status' => $e->response->status(),
                        'body' => mb_substr($e->response->body(), 0, 500),
                    ]);

                    /**
                     * The abort is account-wide, so every declared post metric
                     * is uncollected.
                     */
                    $this->health->unavailable(
                        $account,
                        $this->metricSet($account)->postKeys(),
                        MetricUnavailableReason::PermissionMissing,
                    );

                    return $results;
                }

                if ($this->isPostUnavailable($e)) {
                    $post->update(['platform_unavailable_at' => now()]);

                    Log::warning('Threads analytics: post no longer available on platform, flagged and skipped', [
                        'post_id' => $post->id,
                        'platform_id' => $platformId,
                    ]);

                    continue;
                }

                if ($this->isInvalidMetric($e)) {
                    $metrics = $this->probeInsightsMetrics($account, $platformId, $token);

                    if ($metrics !== []) {
                        $results[$post->id] = $metrics;
                    }

                    continue;
                }

                $this->reportFailure($e);

                continue;
            }
        }

        return $results;
    }

    /**
     * Lifetime metrics come back under total_value and windowed ones under a
     * values series.
     */
    public function fetchAccountMetrics(Account $account): array
    {
        $session = json_decode((string) $account->session, true);
        $token = $session['access_token'] ?? null;

        if (! $token) {
            return [];
        }

        try {
            $response = Http::get("https://graph.threads.net/v1.0/{$account->sid}/threads_insights", [
                'metric' => 'followers_count',
                'access_token' => $token,
            ])->throw()->json();
        } catch (\Throwable $e) {
            if ($this->isTokenRevoked($e)) {
                $account->update(['disconnected_at' => now()]);

                Log::warning('Threads account metrics: access token revoked, account flagged for reconnection', [
                    'account_id' => $account->id,
                    'body' => mb_substr($e->response->body(), 0, 500),
                ]);

                return [];
            }

            $this->reportFailure($e);

            return [];
        }

        $metrics = [];

        foreach ($response['data'] ?? [] as $item) {
            if (($item['name'] ?? null) !== 'followers_count') {
                continue;
            }

            $value = $item['total_value']['value'] ?? $item['values'][0]['value'] ?? null;

            if ($value !== null) {
                $metrics['followers'] = (int) $value;
            }
        }

        return $metrics;
    }

    /**
     * Fold one insights payload into the metrics collected so far.
     *
     * @param  array<string, mixed>  $response
     * @param  array<string, int>  $metrics
     * @return array<string, int>
     */
    private function readInsights(array $response, array $metrics = []): array
    {
        foreach ($response['data'] ?? [] as $item) {
            if (! isset($item['name'])) {
                continue;
            }

            $metrics[$item['name']] = $item['values'][0]['value'] ?? 0;
        }

        return $metrics;
    }

    /**
     * Ask for one metric at a time, because Meta rejects the whole call over a
     * single removed one.
     *
     * Metrics that answer are kept for the rest of the run and only refused
     * ones are flagged. A rate limit or a 5xx proves nothing, so that metric is
     * kept too.
     *
     * @return array<string, int>
     */
    private function probeInsightsMetrics(Account $account, string $platformId, string $token): array
    {
        $metrics = [];
        $kept = [];
        $rejected = [];

        foreach ($this->insightsMetrics as $metric) {
            try {
                $response = Http::get("https://graph.threads.net/v1.0/{$platformId}/insights", [
                    'metric' => $metric,
                    'access_token' => $token,
                ])->throw()->json();
            } catch (\Throwable $e) {
                if ($this->isInvalidMetric($e)) {
                    $rejected[] = $metric;
                } else {
                    $this->reportFailure($e);

                    $kept[] = $metric;
                }

                continue;
            }

            $kept[] = $metric;
            $metrics = $this->readInsights($response ?? [], $metrics);
        }

        $this->insightsMetrics = $kept;

        if ($rejected === []) {
            return $metrics;
        }

        Log::warning('Threads insights metrics rejected by Meta, continuing without them', [
            'account_id' => $account->id,
            'invalid' => $rejected,
            'valid' => $kept,
        ]);

        $this->health->unavailable($account, $rejected, MetricUnavailableReason::MetricDeprecated);

        return $metrics;
    }

    /**
     * Accounts connected before threads_manage_insights was added fail every
     * call until they reconnect.
     *
     * Threads labels these errors either "THApiException" or "OAuthException".
     */
    private function isPermissionError(\Throwable $e): bool
    {
        if (! $e instanceof RequestException) {
            return false;
        }

        if ($e->response->status() === 403) {
            return true;
        }

        $error = $e->response->json('error');

        if (! is_array($error) || ! in_array($error['type'] ?? null, ['OAuthException', 'THApiException'], true)) {
            return false;
        }

        $code = (int) ($error['code'] ?? 0);

        return $code === 10 || ($code >= 200 && $code <= 299);
    }

    /**
     * Determine if Threads no longer serves a metric.
     *
     * Threads phrases this refusal several ways that only share the word
     * "metric". Code 100 alone also covers deleted posts and revoked tokens,
     * which fetch() matches first.
     */
    private function isInvalidMetric(\Throwable $e): bool
    {
        return $e instanceof RequestException
            && (int) $e->response->json('error.code') === 100
            && str_contains(mb_strtolower((string) $e->response->json('error.message')), 'metric');
    }

    /**
     * Subcode 33 means the post was deleted on Threads or is no longer
     * accessible.
     */
    private function isPostUnavailable(\Throwable $e): bool
    {
        if (! $e instanceof RequestException || $e->response->status() !== 400) {
            return false;
        }

        $error = $e->response->json('error');

        if (! is_array($error)) {
            return false;
        }

        return ($error['error_subcode'] ?? null) === 33
            || str_contains((string) ($error['message'] ?? ''), 'does not exist');
    }
}
