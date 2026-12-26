<?php

namespace App\Services\Analytics\Metrics;

use App\Enums\Analytics\MetricScope;
use App\Enums\Analytics\MetricUnavailableReason;
use App\Models\Account;
use App\Services\Analytics\ReportCache;

/**
 * Records why a metric could not be collected, at the moment the driver finds
 * out.
 *
 * Once stored, a refused metric and a real zero look the same, so the reason
 * has to be written down. It is cleared when a later run collects the metric.
 *
 * Entries are keyed "{scope}:{key}", because Facebook declares `likes` at both
 * scopes.
 */
class MetricHealthRecorder
{
    /**
     * Entries flagged by this instance, keyed "{account}|{scope}:{key}".
     *
     * The recorder is a scoped binding, so they live as long as one request or
     * queued job.
     *
     * @var array<string, true>
     */
    private array $flagged = [];

    /**
     * Flag one or more metrics as uncollectable for this account.
     *
     * Flagging the same reason again must save nothing, because every save
     * evicts all cached reports and drivers call this once per post.
     *
     * @param  list<string>  $keys
     */
    public function unavailable(Account $account, array $keys, MetricUnavailableReason $reason, MetricScope $scope = MetricScope::Post): void
    {
        if ($keys === []) {
            return;
        }

        $stored = $account->analytics_metric_health ?? [];
        $health = $stored;

        foreach ($keys as $key) {
            $entry = $this->entryKey($key, $scope);

            $health[$entry] = [
                'reason' => $reason->value,
                'since' => ($health[$entry]['reason'] ?? null) === $reason->value
                    ? ($health[$entry]['since'] ?? now()->toIso8601String())
                    : now()->toIso8601String(),
            ];
        }

        if ($health !== $stored) {
            $account->forceFill(['analytics_metric_health' => $health])->save();

            $this->bustReports();
        }

        $this->rememberFlagged($account, $keys, $scope);
    }

    /**
     * Clear the flag on every metric that just came back with a value.
     *
     * Metrics flagged during this same run are kept: a key that some posts
     * returned says nothing about the posts whose call was refused.
     *
     * @param  list<string>  $keys
     */
    public function collected(Account $account, array $keys, MetricScope $scope = MetricScope::Post): void
    {
        $health = $account->analytics_metric_health ?? [];

        if ($health === [] || $keys === []) {
            return;
        }

        $entries = array_filter(
            array_map(fn (string $key): string => $this->entryKey($key, $scope), $keys),
            fn (string $entry): bool => ! isset($this->flagged[$this->runKey($account, $entry)]),
        );

        $remaining = array_diff_key($health, array_flip($entries));

        if ($remaining === $health) {
            return;
        }

        $account->forceFill([
            'analytics_metric_health' => $remaining === [] ? null : $remaining,
        ])->save();

        $this->bustReports();
    }

    /**
     * Drop every flag, because a reconnected account has a new token.
     */
    public function reset(Account $account): void
    {
        if ($account->analytics_metric_health === null) {
            return;
        }

        $account->forceFill(['analytics_metric_health' => null])->save();

        $this->bustReports();
    }

    /**
     * Invalidate the cached reports, which include the metric health.
     */
    private function bustReports(): void
    {
        ReportCache::bust();
    }

    /**
     * Get the recorded reason for a metric, or null when it is healthy.
     */
    public function reasonFor(Account $account, string $key, MetricScope $scope = MetricScope::Post): ?MetricUnavailableReason
    {
        $reason = $account->analytics_metric_health[$this->entryKey($key, $scope)]['reason'] ?? null;

        return is_string($reason)
            ? MetricUnavailableReason::tryFrom($reason)
            : null;
    }

    private function entryKey(string $key, MetricScope $scope): string
    {
        return $scope->value.':'.$key;
    }

    /**
     * Remember that these metrics were flagged during this run, even when the
     * stored map did not change.
     *
     * @param  list<string>  $keys
     */
    private function rememberFlagged(Account $account, array $keys, MetricScope $scope): void
    {
        foreach ($keys as $key) {
            $this->flagged[$this->runKey($account, $this->entryKey($key, $scope))] = true;
        }
    }

    private function runKey(Account $account, string $entry): string
    {
        return $account->getKey().'|'.$entry;
    }
}
