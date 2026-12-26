<?php

namespace App\Services\Analytics\Drivers;

use App\Contracts\AccountAnalyticsDriver;
use App\Contracts\AnalyticsDriver;
use App\Contracts\DescribesMetrics;
use App\Enums\Analytics\MetricRole;
use App\Enums\Analytics\MetricUnavailableReason;
use App\Enums\Analytics\MetricUnit;
use App\Models\Account;
use App\Models\Post;
use App\Services\Analytics\Metrics\InteractionsDefinition;
use App\Services\Analytics\Metrics\MetricDefinition;
use App\Services\Analytics\Metrics\MetricHealthRecorder;
use App\Services\Analytics\Metrics\MetricSet;
use App\Services\Analytics\Metrics\RateDefinition;
use App\Services\Analytics\ReportsAnalyticsFailures;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class LinkedInAnalyticsDriver implements AccountAnalyticsDriver, AnalyticsDriver, DescribesMetrics
{
    use ReportsAnalyticsFailures;

    private const ORG_METRIC_MAP = [
        'impressionCount' => 'impressions',
        'uniqueImpressionsCount' => 'unique_impressions',
        'likeCount' => 'likes',
        'commentCount' => 'comments',
        'shareCount' => 'shares',
        'clickCount' => 'clicks',
    ];

    /**
     * LinkedIn caps the list size and the gateway caps the URL length, so the
     * posts are fetched in chunks.
     */
    private const ORG_BATCH_SIZE = 20;

    private const MEMBER_METRICS = [
        'IMPRESSION' => 'impressions',
        'MEMBERS_REACHED' => 'reach',
        'REACTION' => 'likes',
        'COMMENT' => 'comments',
        'RESHARE' => 'shares',
        'POST_SAVE' => 'saves',
    ];

    public function __construct(private readonly MetricHealthRecorder $health) {}

    /**
     * LinkedIn's metrics depend on the account: organizations use the
     * share-statistics API and member profiles the creator-analytics API.
     * Members report no account metrics, because LinkedIn publishes no follower
     * count for them.
     */
    public function metricSet(Account $account): MetricSet
    {
        if (str_starts_with((string) $account->sid, 'urn:li:organization:')) {
            return $this->organizationSet();
        }

        return $this->memberSet();
    }

    /**
     * Impressions counts every appearance and is the headline, as in LinkedIn's
     * own page admin. Unique impressions counts people and is the rate
     * denominator.
     */
    private function organizationSet(): MetricSet
    {
        return new MetricSet(
            social: 'linkedin',
            metrics: [
                MetricDefinition::post(
                    key: 'impressions',
                    label: 'Impressions',
                    definition: 'Times this post appeared in a LinkedIn feed. The same person seeing it twice counts twice, so this is not a count of people.',
                    unit: MetricUnit::Events,
                    role: MetricRole::Audience,
                    headline: true,
                ),
                MetricDefinition::post(
                    key: 'unique_impressions',
                    label: 'Unique impressions',
                    definition: 'Members who saw this post at least once, counted once each however often it appeared.',
                    unit: MetricUnit::People,
                    role: MetricRole::Audience,
                ),
                MetricDefinition::post(
                    key: 'likes',
                    label: 'Reactions',
                    definition: 'Reactions on this post, counting every type LinkedIn offers and not only Like.',
                    unit: MetricUnit::Actions,
                    role: MetricRole::Interaction,
                    headline: true,
                ),
                MetricDefinition::post(
                    key: 'comments',
                    label: 'Comments',
                    definition: 'Comments left on this post.',
                    unit: MetricUnit::Actions,
                    role: MetricRole::Interaction,
                    headline: true,
                ),
                MetricDefinition::post(
                    key: 'shares',
                    label: 'Reposts',
                    definition: 'Times this post was reposted to someone else\'s feed.',
                    unit: MetricUnit::Actions,
                    role: MetricRole::Amplification,
                    headline: true,
                ),
                MetricDefinition::post(
                    key: 'clicks',
                    label: 'Clicks',
                    definition: 'Clicks on this post itself, such as its link, image or page name. Reactions and comments are counted separately.',
                    unit: MetricUnit::Actions,
                    role: MetricRole::Click,
                ),
                MetricDefinition::account(
                    key: 'followers',
                    label: 'Followers',
                    definition: 'People following this page, as of each daily snapshot.',
                    unit: MetricUnit::People,
                    headline: true,
                ),
            ],
            interactions: InteractionsDefinition::components(
                keys: ['likes', 'comments', 'shares'],
                label: 'Interactions',
                definition: 'Reactions, comments and reposts added together. LinkedIn reports no total of its own, and clicks are left out because a click is a visit rather than an engagement with the post.',
            ),
            rates: [
                new RateDefinition(
                    key: 'engagement_rate',
                    label: 'Engagement rate',
                    definition: 'Interactions divided by unique impressions — the share of the people who saw the post that reacted, commented or reposted. Because LinkedIn unique impressions count people rather than deliveries, this is directly comparable to published benchmarks.',
                    numeratorKey: RateDefinition::INTERACTIONS,
                    denominatorKey: 'unique_impressions',
                ),
            ],
        );
    }

    /**
     * Saves is only declared when the configured API version can serve it.
     */
    private function memberSet(): MetricSet
    {
        $supportsSaves = $this->supportsMemberSaves();

        $saves = $supportsSaves ? [
            MetricDefinition::post(
                key: 'saves',
                label: 'Saves',
                definition: 'Members who saved this post to come back to later.',
                unit: MetricUnit::Actions,
                role: MetricRole::Interaction,
            ),
        ] : [];

        return new MetricSet(
            social: 'linkedin',
            metrics: [
                MetricDefinition::post(
                    key: 'impressions',
                    label: 'Impressions',
                    definition: 'Times this post appeared in a LinkedIn feed. The same person seeing it twice counts twice, so this is not a count of people.',
                    unit: MetricUnit::Events,
                    role: MetricRole::Audience,
                    headline: true,
                ),
                MetricDefinition::post(
                    key: 'reach',
                    label: 'Reach',
                    definition: 'Members who saw this post at least once, counted once each however often it appeared.',
                    unit: MetricUnit::People,
                    role: MetricRole::Audience,
                ),
                MetricDefinition::post(
                    key: 'likes',
                    label: 'Reactions',
                    definition: 'Reactions on this post, counting every type LinkedIn offers and not only Like.',
                    unit: MetricUnit::Actions,
                    role: MetricRole::Interaction,
                    headline: true,
                ),
                MetricDefinition::post(
                    key: 'comments',
                    label: 'Comments',
                    definition: 'Comments left on this post.',
                    unit: MetricUnit::Actions,
                    role: MetricRole::Interaction,
                    headline: true,
                ),
                MetricDefinition::post(
                    key: 'shares',
                    label: 'Reposts',
                    definition: 'Times this post was reposted to someone else\'s feed.',
                    unit: MetricUnit::Actions,
                    role: MetricRole::Amplification,
                    headline: true,
                ),
                ...$saves,
            ],
            interactions: InteractionsDefinition::components(
                keys: $supportsSaves ? ['likes', 'comments', 'shares', 'saves'] : ['likes', 'comments', 'shares'],
                label: 'Interactions',
                definition: $supportsSaves
                    ? 'Reactions, comments, reposts and saves added together, because LinkedIn reports no total of its own for a member profile.'
                    : 'Reactions, comments and reposts added together, because LinkedIn reports no total of its own for a member profile.',
            ),
            rates: [
                new RateDefinition(
                    key: 'engagement_rate',
                    label: 'Engagement rate',
                    definition: $supportsSaves
                        ? 'Interactions divided by reach — the share of the people who saw the post that reacted, commented, reposted or saved it. Because LinkedIn reach counts people rather than deliveries, this is directly comparable to published benchmarks.'
                        : 'Interactions divided by reach — the share of the people who saw the post that reacted, commented or reposted. Because LinkedIn reach counts people rather than deliveries, this is directly comparable to published benchmarks.',
                    numeratorKey: RateDefinition::INTERACTIONS,
                    denominatorKey: 'reach',
                ),
            ],
        );
    }

    /**
     * POST_SAVE only exists from LinkedIn-Version 202604.
     */
    private function supportsMemberSaves(): bool
    {
        return (int) config('services.linkedin.api_version') >= 202604;
    }

    public function fetch(Account $account, Collection $posts): array
    {
        $session = json_decode($account->session, true);
        $token = $session['access_token'] ?? null;

        if (! $token) {
            return [];
        }

        if (str_starts_with((string) $account->sid, 'urn:li:organization:')) {
            return $this->fetchOrganization($account, $token, $posts);
        }

        return $this->fetchMember($account, $token, $posts);
    }

    /**
     * LinkedIn exposes no follower count for member profiles.
     */
    public function fetchAccountMetrics(Account $account): array
    {
        $session = json_decode($account->session, true);
        $token = $session['access_token'] ?? null;

        if (! $token || ! str_starts_with((string) $account->sid, 'urn:li:organization:')) {
            return [];
        }

        $url = 'https://api.linkedin.com/rest/networkSizes/'
            .rawurlencode($account->sid)
            .'?edgeType=COMPANY_FOLLOWED_BY_MEMBER';

        try {
            $response = $this->http($token)->get($url)->throw()->json();
        } catch (\Throwable $e) {
            $this->logFailure('LinkedIn account metrics: follower count fetch failed', $e, [
                'organization' => $account->sid,
            ]);

            return [];
        }

        if (! isset($response['firstDegreeSize'])) {
            return [];
        }

        return ['followers' => (int) $response['firstDegreeSize']];
    }

    /**
     * @return array<int, array<string, int>>
     */
    private function fetchOrganization(Account $account, string $token, Collection $posts): array
    {
        $byUgcPost = [];
        $byShare = [];

        foreach ($posts as $post) {
            $platformId = $post->metadata['platform_id'] ?? null;

            if (! $platformId) {
                continue;
            }

            if (str_starts_with($platformId, 'urn:li:ugcPost:')) {
                $byUgcPost[$platformId] = $post->id;
            } elseif (str_starts_with($platformId, 'urn:li:share:')) {
                $byShare[$platformId] = $post->id;
            }
        }

        return $this->fetchOrgBatch($account, $token, $byUgcPost, 'ugcPosts')
            + $this->fetchOrgBatch($account, $token, $byShare, 'shares');
    }

    /**
     * @param  array<string, int>  $lookup  URN -> post id
     * @return array<int, array<string, int>>
     */
    private function fetchOrgBatch(Account $account, string $token, array $lookup, string $param): array
    {
        $results = [];

        foreach (array_chunk($lookup, self::ORG_BATCH_SIZE, preserve_keys: true) as $chunk) {
            $results += $this->fetchOrgChunk($account, $token, $chunk, $param);
        }

        return $results;
    }

    /**
     * @param  array<string, int>  $lookup  URN -> post id
     * @return array<int, array<string, int>>
     */
    private function fetchOrgChunk(Account $account, string $token, array $lookup, string $param): array
    {
        if ($lookup === []) {
            return [];
        }

        $orgUrn = (string) $account->sid;
        $encoded = array_map('rawurlencode', array_keys($lookup));

        /**
         * Rest.li 2.0 wants a literal comma between the elements of a
         * `List(...)` parameter. Encoding it makes LinkedIn read the list as
         * one value.
         */
        $listParam = 'List('.implode(',', $encoded).')';
        $url = sprintf(
            'https://api.linkedin.com/rest/organizationalEntityShareStatistics?q=organizationalEntity&organizationalEntity=%s&%s=%s',
            rawurlencode($orgUrn),
            $param,
            $listParam,
        );

        try {
            $response = $this->http($token)->get($url)->throw()->json();
        } catch (\Throwable $e) {
            if ($this->isBatchUnavailable($e)) {
                Post::query()
                    ->whereIn('id', array_values($lookup))
                    ->update(['platform_unavailable_at' => now()]);

                Log::warning('LinkedIn org analytics: no post in batch available on platform, flagged and skipped', [
                    'organization' => $orgUrn,
                    'param' => $param,
                    'post_ids' => array_values($lookup),
                ]);

                return [];
            }

            $this->logFailure('LinkedIn org analytics: batch fetch failed', $e, [
                'organization' => $orgUrn,
                'param' => $param,
            ]);

            /**
             * One call carries every post metric, so a refused token costs them
             * all. Only a refusal is recorded: other failures need a deploy or
             * resolve themselves.
             */
            if ($this->isTokenRefused($e)) {
                $this->health->unavailable(
                    $account,
                    $this->metricSet($account)->postKeys(),
                    MetricUnavailableReason::PermissionMissing,
                );
            }

            return [];
        }

        $results = [];

        foreach ($response['elements'] ?? [] as $element) {
            $urn = $element['ugcPost'] ?? $element['share'] ?? null;
            $postId = $urn !== null ? ($lookup[$urn] ?? null) : null;

            if (! $postId) {
                continue;
            }

            $stats = $element['totalShareStatistics'] ?? [];
            $metrics = [];

            foreach ($stats as $key => $value) {
                $normalized = self::ORG_METRIC_MAP[$key] ?? null;

                if ($normalized === null) {
                    continue;
                }

                $metrics[$normalized] = (int) $value;
            }

            if ($metrics !== []) {
                $results[$postId] = $metrics;
            }
        }

        return $results;
    }

    /**
     * LinkedIn answers this 400 only when every post in the batch was deleted.
     * Mixed batches succeed with partial elements.
     */
    private function isBatchUnavailable(\Throwable $e): bool
    {
        return $e instanceof RequestException
            && $e->response->status() === 400
            && str_contains((string) $e->response->json('message'), 'Unable to get activityIds from any');
    }

    /**
     * LinkedIn answers a 404 NOT_FOUND for a deleted member post. The message
     * is matched so a generic endpoint 404 doesn't flag every post.
     */
    private function isPostUnavailable(\Throwable $e): bool
    {
        return $e instanceof RequestException
            && $e->response->status() === 404
            && str_contains((string) $e->response->json('message'), 'NOT_FOUND');
    }

    /**
     * @return array<int, array<string, int>>
     */
    private function fetchMember(Account $account, string $token, Collection $posts): array
    {
        $results = [];
        $memberMetrics = $this->memberMetrics();

        foreach ($posts as $post) {
            $platformId = $post->metadata['platform_id'] ?? null;

            if (! $platformId) {
                continue;
            }

            // This endpoint only accepts share URNs, so legacy ugcPost posts
            // are skipped. Nothing is flagged, because the account's other
            // posts still report every metric.
            if (str_starts_with($platformId, 'urn:li:ugcPost:')) {
                continue;
            }

            $entity = '(share:'.rawurlencode($platformId).')';
            $metrics = [];

            foreach ($memberMetrics as $queryType => $normalizedKey) {
                $url = sprintf(
                    'https://api.linkedin.com/rest/memberCreatorPostAnalytics?q=entity&entity=%s&queryType=%s&aggregation=TOTAL',
                    $entity,
                    $queryType,
                );

                try {
                    $response = $this->http($token)->get($url)->throw()->json();
                } catch (\Throwable $e) {
                    if ($this->isPostUnavailable($e)) {
                        $post->update(['platform_unavailable_at' => now()]);

                        Log::warning('LinkedIn member analytics: post unavailable on platform, flagged and skipped', [
                            'post_id' => $post->id,
                        ]);

                        continue 2;
                    }

                    $rateLimited = $e instanceof RequestException && $e->response->status() === 429;

                    $this->logFailure(
                        $rateLimited
                            ? 'LinkedIn member analytics: rate limited, aborting account fetch'
                            : 'LinkedIn member analytics: metric fetch failed',
                        $e,
                        ['post_id' => $post->id, 'queryType' => $queryType],
                    );

                    /**
                     * A rate limit is over by the next run, so it records no
                     * health.
                     */
                    if ($rateLimited) {
                        if ($metrics !== []) {
                            $results[$post->id] = $metrics;
                        }

                        return $results;
                    }

                    $this->recordRefusedMetric($account, $normalizedKey, $e);

                    continue;
                }

                $count = 0;

                foreach ($response['elements'] ?? [] as $element) {
                    $count += (int) ($element['count'] ?? 0);
                }

                $metrics[$normalizedKey] = $count;
            }

            if ($metrics !== []) {
                $results[$post->id] = $metrics;
            }
        }

        return $results;
    }

    /**
     * Older API versions reject the whole request when POST_SAVE is asked for.
     *
     * @return array<string, string>
     */
    private function memberMetrics(): array
    {
        $metrics = self::MEMBER_METRICS;

        if (! $this->supportsMemberSaves()) {
            unset($metrics['POST_SAVE']);
        }

        return $metrics;
    }

    /**
     * Record that LinkedIn refused one member metric, when the failure will
     * repeat on every run.
     *
     * Each metric is fetched on its own, so without this record a refused one
     * would read as a measured zero. Transient failures are not recorded.
     */
    private function recordRefusedMetric(Account $account, string $key, \Throwable $e): void
    {
        $reason = match (true) {
            $this->isTokenRefused($e) => MetricUnavailableReason::PermissionMissing,
            $this->isRejectedQueryType($e) => MetricUnavailableReason::MetricDeprecated,
            default => null,
        };

        if ($reason === null) {
            return;
        }

        $this->health->unavailable($account, $this->declaredPostKeys($account, [$key]), $reason);
    }

    /**
     * Narrow a set of normalized keys to the ones this account declares.
     *
     * @param  list<string>  $keys
     * @return list<string>
     */
    private function declaredPostKeys(Account $account, array $keys): array
    {
        return array_values(array_intersect($keys, $this->metricSet($account)->postKeys()));
    }

    /**
     * Determine if LinkedIn refuses the stored token, which repeats on every
     * run until the account is reconnected.
     *
     * 403 means it predates a required scope and 401 that it is no longer
     * valid.
     */
    private function isTokenRefused(\Throwable $e): bool
    {
        return $e instanceof RequestException
            && in_array($e->response->status(), [401, 403], true);
    }

    /**
     * Matched on the field name, because a malformed query is also a 400 but
     * costs every metric equally.
     */
    private function isRejectedQueryType(\Throwable $e): bool
    {
        return $e instanceof RequestException
            && $e->response->status() === 400
            && str_contains((string) $e->response->json('message'), 'queryType');
    }

    /**
     * @param  array<string, mixed>  $context
     */
    private function logFailure(string $message, \Throwable $e, array $context): void
    {
        if ($e instanceof RequestException) {
            $context['status'] = $e->response->status();
            $context['body'] = mb_substr($e->response->body(), 0, 500);
        }

        $context['error'] = $e->getMessage();
        $context['api_version'] = config('services.linkedin.api_version');

        Log::error($message, $context);

        // LinkedIn's gateway often answers 5xx for individual posts. It is
        // logged above and retried on the next run, so it isn't reported.
        if ($e instanceof RequestException && $e->response->status() >= 500) {
            return;
        }

        $this->reportFailure($e);
    }

    private function http(string $token): PendingRequest
    {
        return Http::withToken($token)
            ->connectTimeout(5)
            ->timeout(10)
            ->withHeaders([
                'LinkedIn-Version' => config('services.linkedin.api_version'),
                'X-Restli-Protocol-Version' => '2.0.0',
            ]);
    }
}
