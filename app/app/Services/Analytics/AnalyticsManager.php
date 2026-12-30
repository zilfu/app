<?php

namespace App\Services\Analytics;

use App\Contracts\AnalyticsDriver;
use App\Contracts\DescribesMetrics;
use App\Models\Account;
use App\Services\Analytics\Drivers\BlueskyAnalyticsDriver;
use App\Services\Analytics\Drivers\FacebookAnalyticsDriver;
use App\Services\Analytics\Drivers\InstagramAnalyticsDriver;
use App\Services\Analytics\Drivers\LinkedInAnalyticsDriver;
use App\Services\Analytics\Drivers\PinterestAnalyticsDriver;
use App\Services\Analytics\Drivers\ThreadsAnalyticsDriver;
use App\Services\Analytics\Drivers\TikTokAnalyticsDriver;
use App\Services\Analytics\Drivers\XAnalyticsDriver;
use App\Services\Analytics\Drivers\YouTubeAnalyticsDriver;
use App\Services\Analytics\Metrics\MetricSet;
use App\Services\OAuth\OAuthManager;

class AnalyticsManager
{
    /** @var array<string, class-string<AnalyticsDriver>> */
    protected array $drivers = [
        'instagram' => InstagramAnalyticsDriver::class,
        'threads' => ThreadsAnalyticsDriver::class,
        'tiktok' => TikTokAnalyticsDriver::class,
        'facebook' => FacebookAnalyticsDriver::class,
        'pinterest' => PinterestAnalyticsDriver::class,
        'x' => XAnalyticsDriver::class,
        'linkedin' => LinkedInAnalyticsDriver::class,
        'youtube' => YouTubeAnalyticsDriver::class,
        'bluesky' => BlueskyAnalyticsDriver::class,
    ];

    /** @var array<int|string, MetricSet|null> */
    protected array $metricSets = [];

    public function __construct(private readonly OAuthManager $oauth) {}

    public function driver(string $social): AnalyticsDriver
    {
        if (! isset($this->drivers[$social])) {
            throw new \InvalidArgumentException("Unsupported analytics driver: {$social}");
        }

        return app($this->drivers[$social]);
    }

    /**
     * Determine if a social has a driver, even when its polling is switched
     * off.
     */
    public function hasDriver(string $social): bool
    {
        return isset($this->drivers[$social]);
    }

    /**
     * Get the metric catalogue for an account, or null when its driver has
     * none.
     *
     * Memoized per account rather than per social, because LinkedIn
     * organizations and member profiles declare different metrics. Unsaved
     * models bypass the memo.
     */
    public function metricSet(Account $account): ?MetricSet
    {
        $id = $account->getKey();

        if ($id === null) {
            return $this->describe($account);
        }

        if (! array_key_exists($id, $this->metricSets)) {
            $this->metricSets[$id] = $this->describe($account);
        }

        return $this->metricSets[$id];
    }

    private function describe(Account $account): ?MetricSet
    {
        if (! $this->hasDriver($account->social)) {
            return null;
        }

        $driver = $this->driver($account->social);

        return $driver instanceof DescribesMetrics
            ? $driver->metricSet($account)
            : null;
    }

    /**
     * Get every social with a driver, whether or not it is enabled.
     *
     * @return array<int, string>
     */
    public function supported(): array
    {
        return array_keys($this->drivers);
    }

    /**
     * Determine if an account's analytics are collected: its social has a
     * driver and is on for the account's owner.
     */
    public function collects(Account $account): bool
    {
        return $this->hasDriver($account->social) && $this->oauth->isEnabledFor($account);
    }
}
