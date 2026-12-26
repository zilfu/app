<?php

namespace App\Services\Analytics\Drivers;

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
use App\Support\TikTokPublishId;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class TikTokAnalyticsDriver implements AnalyticsDriver, DescribesMetrics
{
    use ReportsAnalyticsFailures;

    /**
     * TikTok's video fields, mapped to Zilfu's canonical names.
     */
    private const METRIC_MAP = [
        'view_count' => 'views',
        'like_count' => 'likes',
        'comment_count' => 'comments',
        'share_count' => 'shares',
    ];

    /**
     * The error codes that mean the token can't read video stats until the user
     * reconnects.
     *
     * TikTok refuses the whole `fields` list over one missing scope, so a
     * refusal is never partial.
     *
     * @var list<string>
     */
    private const SCOPE_REFUSAL_CODES = [
        'scope_not_authorized',
        'scope_permission_missed',
    ];

    /**
     * The error codes that clear on their own by the next run, and so never
     * flag anything.
     *
     * @var list<string>
     */
    private const TRANSIENT_CODES = [
        'rate_limit_exceeded',
        'spam_risk_too_many_requests',
        'internal_error',
    ];

    public function __construct(private readonly MetricHealthRecorder $health) {}

    /**
     * TikTok exposes no follower history, so no account metric is declared.
     */
    public function metricSet(Account $account): MetricSet
    {
        return new MetricSet(
            social: 'tiktok',
            metrics: [
                MetricDefinition::post(
                    key: 'views',
                    label: 'Views',
                    definition: 'Times this video started playing, counted as soon as playback begins. The same person seeing it twice counts twice, so this is not a count of people.',
                    unit: MetricUnit::Events,
                    role: MetricRole::Audience,
                    headline: true,
                ),
                MetricDefinition::post(
                    key: 'likes',
                    label: 'Likes',
                    definition: 'Accounts that liked this video.',
                    unit: MetricUnit::Actions,
                    role: MetricRole::Interaction,
                    headline: true,
                ),
                MetricDefinition::post(
                    key: 'comments',
                    label: 'Comments',
                    definition: 'Comments left on this video.',
                    unit: MetricUnit::Actions,
                    role: MetricRole::Interaction,
                    headline: true,
                ),
                MetricDefinition::post(
                    key: 'shares',
                    label: 'Shares',
                    definition: 'Times this video was sent on, including sends to other apps.',
                    unit: MetricUnit::Actions,
                    role: MetricRole::Amplification,
                    headline: true,
                ),
            ],
            interactions: InteractionsDefinition::components(
                keys: ['likes', 'comments', 'shares'],
                label: 'Interactions',
                definition: 'Likes, comments and shares added together. TikTok reports no total of its own, so this is summed from the parts.',
            ),
            rates: [
                new RateDefinition(
                    key: 'engagement_rate',
                    label: 'Engagement rate',
                    definition: 'Interactions divided by views — the share of times this video was played that ended in someone interacting with it. Because TikTok views count deliveries rather than people, this reads lower than published benchmarks.',
                    numeratorKey: RateDefinition::INTERACTIONS,
                    denominatorKey: 'views',
                ),
            ],
        );
    }

    /**
     * TikTok refuses either with an HTTP error or with a 200 carrying an
     * `error.code` other than `ok`. A missing scope aborts the run and is
     * recorded, anything else is left to the next run.
     */
    public function fetch(Account $account, Collection $posts): array
    {
        $session = json_decode($account->session, true);
        $token = $session['access_token'];

        $results = [];

        $identified = $posts->filter(fn ($post) => filled($post->metadata['platform_id'] ?? null));

        $filteredPosts = $identified->filter(fn ($post) => $this->isQueryableVideoId($post->metadata['platform_id']));

        $unqueryable = $identified->count() - $filteredPosts->count();

        if ($unqueryable > 0) {
            Log::warning('TikTok analytics: posts skipped, stored id is not a video id', [
                'account_id' => $account->id,
                'skipped' => $unqueryable,
            ]);
        }

        foreach ($filteredPosts->chunk(20) as $chunk) {
            $videoIds = $chunk->map(fn ($post) => (string) $post->metadata['platform_id'])->values()->all();

            try {
                $response = Http::withToken($token)
                    ->withQueryParameters([
                        'fields' => implode(',', ['id', 'share_url', ...array_keys(self::METRIC_MAP)]),
                    ])
                    ->post('https://open.tiktokapis.com/v2/video/query/', [
                        'filters' => ['video_ids' => $videoIds],
                    ])
                    ->throw()
                    ->json();

                $errorCode = $this->errorCodeIn($response['error'] ?? null);

                if ($errorCode !== null) {
                    if ($this->isScopeRefusal($errorCode)) {
                        $this->flagScopeRefusal($account, $errorCode, 200);

                        return $results;
                    }

                    /**
                     * Not attributable to any one metric, so it is logged
                     * rather than flagged.
                     */
                    Log::warning('TikTok analytics: video query refused, chunk skipped', [
                        'account_id' => $account->id,
                        'error_code' => $errorCode,
                        'transient' => in_array($errorCode, self::TRANSIENT_CODES, true),
                    ]);

                    continue;
                }

                $postLookup = [];
                foreach ($chunk as $post) {
                    $postLookup[$post->metadata['platform_id']] = $post->id;
                }

                foreach ($response['data']['videos'] ?? [] as $video) {
                    $postId = $postLookup[$video['id']] ?? null;

                    if (! $postId) {
                        continue;
                    }

                    $permalink = $video['share_url'] ?? null;

                    if (is_string($permalink) && str_starts_with($permalink, 'https://')) {
                        $post = $chunk->firstWhere('id', $postId);
                        $post->update(['metadata' => array_merge($post->metadata ?? [], ['permalink' => $permalink])]);
                    }

                    $metrics = [];

                    foreach (self::METRIC_MAP as $field => $key) {
                        $metrics[$key] = (int) ($video[$field] ?? 0);
                    }

                    $results[$postId] = $metrics;
                }
            } catch (\Throwable $e) {
                $errorCode = $e instanceof RequestException
                    ? $this->errorCodeIn($e->response->json('error'))
                    : null;

                if ($errorCode !== null && $this->isScopeRefusal($errorCode)) {
                    $this->flagScopeRefusal($account, $errorCode, $e->response->status());

                    return $results;
                }

                $this->reportFailure($e);

                continue;
            }
        }

        return $results;
    }

    /**
     * Determine if /v2/video/query/ can be asked about an id.
     *
     * Older posts may hold a publish id instead of a video id, and the endpoint
     * refuses the entire request over one. `posts:repair-tiktok-ids` resolves
     * or retires them.
     */
    private function isQueryableVideoId(mixed $platformId): bool
    {
        return ! TikTokPublishId::matches($platformId);
    }

    /**
     * Get the refusal code in a TikTok error object, or null when it says `ok`.
     */
    private function errorCodeIn(mixed $error): ?string
    {
        if (! is_array($error)) {
            return null;
        }

        $code = $error['code'] ?? null;

        return is_string($code) && $code !== 'ok' ? $code : null;
    }

    private function isScopeRefusal(string $code): bool
    {
        return in_array($code, self::SCOPE_REFUSAL_CODES, true);
    }

    /**
     * Record that the token can't read video stats, which costs every declared
     * post metric.
     */
    private function flagScopeRefusal(Account $account, string $code, int $status): void
    {
        Log::warning('TikTok analytics: token missing video stats scope, aborting account fetch', [
            'account_id' => $account->id,
            'status' => $status,
            'error_code' => $code,
        ]);

        $this->health->unavailable(
            $account,
            $this->metricSet($account)->postKeys(),
            MetricUnavailableReason::PermissionMissing,
        );
    }
}
