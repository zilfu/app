<?php

namespace App\Services\Analytics\Drivers;

use App\Contracts\AccountAnalyticsDriver;
use App\Contracts\AnalyticsDriver;
use App\Contracts\DescribesMetrics;
use App\Enums\Analytics\MetricAccumulation;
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

class PinterestAnalyticsDriver implements AccountAnalyticsDriver, AnalyticsDriver, DescribesMetrics
{
    use ReportsAnalyticsFailures;

    private const ACCOUNT_METRIC_MAP = [
        'follower_count' => 'followers',
        'following_count' => 'following',
        'monthly_views' => 'monthly_views',
        'pin_count' => 'pins',
        'board_count' => 'boards',
    ];

    private const METRIC_TYPES = 'IMPRESSION,SAVE,PIN_CLICK,OUTBOUND_CLICK';

    private const METRIC_MAP = [
        'IMPRESSION' => 'impressions',
        'SAVE' => 'saves',
        'PIN_CLICK' => 'pin_clicks',
        'OUTBOUND_CLICK' => 'outbound_clicks',
    ];

    public function __construct(private readonly MetricHealthRecorder $health) {}

    /**
     * Pinterest has no like or comment button, so neither metric is declared.
     */
    public function metricSet(Account $account): MetricSet
    {
        return new MetricSet(
            social: 'pinterest',
            metrics: [
                MetricDefinition::post(
                    key: 'impressions',
                    label: 'Impressions',
                    definition: 'Times this pin appeared on screen in the last 90 days. The same person seeing it twice counts twice, so this is not a count of people.',
                    unit: MetricUnit::Events,
                    role: MetricRole::Audience,
                    headline: true,
                    accumulation: MetricAccumulation::Windowed,
                    windowDays: 90,
                ),
                MetricDefinition::post(
                    key: 'saves',
                    label: 'Saves',
                    definition: 'Times someone saved this pin to one of their own boards in the last 90 days, putting it in front of their followers too.',
                    unit: MetricUnit::Actions,
                    role: MetricRole::Amplification,
                    headline: true,
                    accumulation: MetricAccumulation::Windowed,
                    windowDays: 90,
                ),
                MetricDefinition::post(
                    key: 'pin_clicks',
                    label: 'Pin clicks',
                    definition: 'Times someone tapped this pin to open it on Pinterest in the last 90 days. They stayed on Pinterest.',
                    unit: MetricUnit::Actions,
                    role: MetricRole::Click,
                    headline: true,
                    accumulation: MetricAccumulation::Windowed,
                    windowDays: 90,
                ),
                MetricDefinition::post(
                    key: 'outbound_clicks',
                    label: 'Outbound clicks',
                    definition: 'Times someone clicked through to your website from this pin in the last 90 days. They left Pinterest.',
                    unit: MetricUnit::Actions,
                    role: MetricRole::Click,
                    headline: true,
                    accumulation: MetricAccumulation::Windowed,
                    windowDays: 90,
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
                    key: 'monthly_views',
                    label: 'Monthly views',
                    definition: "Pinterest's own count of times this profile's pins were seen in the last 30 days.",
                    unit: MetricUnit::Events,
                    role: MetricRole::Audience,
                    accumulation: MetricAccumulation::Windowed,
                    windowDays: 30,
                ),
                MetricDefinition::account(
                    key: 'pins',
                    label: 'Pins',
                    definition: 'Total pins on this profile, including anything published outside Zilfu.',
                    unit: MetricUnit::Count,
                ),
                MetricDefinition::account(
                    key: 'boards',
                    label: 'Boards',
                    definition: 'Total boards on this profile.',
                    unit: MetricUnit::Count,
                ),
            ],
            interactions: InteractionsDefinition::components(
                keys: ['saves'],
                label: 'Interactions',
                definition: 'Saves. Pinterest has no like or comment button and reports no total of its own, so saving a pin is the only interaction counted here.',
            ),
            rates: [
                new RateDefinition(
                    key: 'save_rate',
                    label: 'Save rate',
                    definition: 'Saves divided by impressions — the share of times this pin was seen that ended in someone saving it. Because Pinterest impressions count deliveries rather than people, this reads lower than published benchmarks.',
                    numeratorKey: 'saves',
                    denominatorKey: 'impressions',
                ),
                new RateDefinition(
                    key: 'outbound_ctr',
                    label: 'Outbound click rate',
                    definition: 'Outbound clicks divided by impressions — the share of times this pin was seen that sent someone to your website. Because Pinterest impressions count deliveries rather than people, this reads lower than published benchmarks.',
                    numeratorKey: 'outbound_clicks',
                    denominatorKey: 'impressions',
                ),
            ],
        );
    }

    public function fetch(Account $account, Collection $posts): array
    {
        $session = json_decode($account->session, true);
        $token = $session['access_token'];

        $startDate = now()->subDays(90)->toDateString();
        $endDate = now()->toDateString();

        $results = [];

        foreach ($posts as $post) {
            $platformId = $post->metadata['platform_id'] ?? null;

            if (! $platformId) {
                continue;
            }

            try {
                $response = Http::withToken($token)
                    ->get("https://api.pinterest.com/v5/pins/{$platformId}/analytics", [
                        'start_date' => $startDate,
                        'end_date' => $endDate,
                        'metric_types' => self::METRIC_TYPES,
                    ])
                    ->throw()
                    ->json();
            } catch (\Throwable $e) {
                if ($this->isPermissionRefusal($e)) {
                    Log::warning('Pinterest analytics: token not permitted to read pin analytics, aborting account fetch', [
                        'account_id' => $account->id,
                        'post_id' => $post->id,
                        'status' => $e->response->status(),
                        'body' => mb_substr($e->response->body(), 0, 500),
                    ]);

                    /**
                     * The refusal belongs to the token, not to this pin, so it
                     * costs every declared post metric.
                     */
                    $this->health->unavailable(
                        $account,
                        $this->metricSet($account)->postKeys(),
                        MetricUnavailableReason::PermissionMissing,
                    );

                    return $results;
                }

                if ($this->isRejectedMetricTypes($e)) {
                    Log::warning('Pinterest analytics: metric types rejected, aborting account fetch', [
                        'account_id' => $account->id,
                        'post_id' => $post->id,
                        'requested' => self::METRIC_TYPES,
                        'body' => mb_substr($e->response->body(), 0, 500),
                    ]);

                    /**
                     * Pinterest rejects the whole call over one unknown metric
                     * type, and every pin asks for the same list, so there is
                     * nothing left to collect.
                     */
                    $this->health->unavailable(
                        $account,
                        $this->requestedPostKeys(),
                        MetricUnavailableReason::MetricDeprecated,
                    );

                    return $results;
                }

                if ($this->isPinUnavailable($e)) {
                    $post->update(['platform_unavailable_at' => now()]);

                    Log::warning('Pinterest analytics: pin no longer available on platform, flagged and skipped', [
                        'post_id' => $post->id,
                        'platform_id' => $platformId,
                    ]);

                    continue;
                }

                $this->reportFailure($e);

                continue;
            }

            $summary = $response['all']['summary_metrics'] ?? [];
            $metrics = [];

            /**
             * A missing key or a zero is normal here: these are 90-day rolling
             * counters, and a new pin reports nothing yet.
             */
            foreach ($summary as $name => $value) {
                $key = self::METRIC_MAP[$name] ?? null;

                if (! $key) {
                    continue;
                }

                $metrics[$key] = (int) $value;
            }

            if ($metrics !== []) {
                $results[$post->id] = $metrics;
            }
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
                ->get('https://api.pinterest.com/v5/user_account')
                ->throw()
                ->json();
        } catch (\Throwable $e) {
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
     * Get the stored keys that one pin-analytics call is responsible for.
     *
     * @return list<string>
     */
    private function requestedPostKeys(): array
    {
        return array_values(array_unique(self::METRIC_MAP));
    }

    /**
     * Determine if Pinterest refuses to serve analytics under this token.
     *
     * 401 means the token is no longer accepted. 403 means a missing scope or a
     * personal account, since only business accounts get pin analytics.
     */
    private function isPermissionRefusal(\Throwable $e): bool
    {
        return $e instanceof RequestException
            && in_array($e->response->status(), [401, 403], true);
    }

    /**
     * Pinterest answers a 404 for a deleted pin. The rest of the path is fixed,
     * so it can only be about the pin.
     */
    private function isPinUnavailable(\Throwable $e): bool
    {
        return $e instanceof RequestException
            && $e->response->status() === 404;
    }

    /**
     * Determine if Pinterest rejected the requested metric_types rather than
     * the token.
     *
     * Matched on the message, because a malformed date or an unknown pin id is
     * a 400 too.
     */
    private function isRejectedMetricTypes(\Throwable $e): bool
    {
        if (! $e instanceof RequestException || $e->response->status() !== 400) {
            return false;
        }

        $message = $e->response->json('message');

        return is_string($message) && str_contains(mb_strtolower($message), 'metric');
    }
}
