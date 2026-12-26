<?php

namespace App\Services\Analytics\Reporting;

use App\Enums\Analytics\CollectionState;
use App\Enums\Analytics\MetricScope;
use App\Enums\Analytics\MetricStatus;
use App\Enums\Analytics\MetricUnavailableReason;
use App\Models\Account;
use App\Services\Analytics\AnalyticsManager;
use App\Services\Analytics\Metrics\MetricHealthRecorder;
use App\Services\Analytics\Metrics\MetricSet;
use Carbon\Carbon;

/**
 * Resolves how much of an account's analytics can be trusted right now.
 */
class CollectionStatus
{
    /** Matches the everyFourHours() schedule on analytics:fetch. */
    public const CADENCE_HOURS = 4;

    /** Matches the published_at floor in FetchPostAnalytics. */
    public const POLLING_WINDOW_DAYS = 90;

    public function __construct(
        private readonly AnalyticsManager $manager,
        private readonly MetricHealthRecorder $health,
    ) {}

    /**
     * @return array{state: CollectionState, reason: string|null, remedy: string|null, last_collected_at: string|null, cadence_hours: int, polling_window_days: int}
     */
    public function for(Account $account, ?MetricSet $set): array
    {
        $state = $this->state($account, $set);
        $reason = $this->reason($account, $state);

        return [
            'state' => $state,
            'reason' => $reason,
            'remedy' => $this->remedy($account, $state),
            'last_collected_at' => $this->lastCollectedAt($account)?->toIso8601String(),
            'cadence_hours' => self::CADENCE_HOURS,
            'polling_window_days' => self::POLLING_WINDOW_DAYS,
        ];
    }

    /**
     * Get the one next step worth offering.
     *
     * Flagged metrics decide before the account's state does, because no
     * reconnect can restore a metric the platform removed.
     */
    private function remedy(Account $account, CollectionState $state): ?string
    {
        if (! in_array($state, [CollectionState::Partial, CollectionState::NeverCollected], true)) {
            return $state->remedy();
        }

        return $this->actionableRemedy($account) ?? $state->remedy();
    }

    /**
     * Get the most actionable remedy among the flagged metrics, however many
     * carry it.
     */
    private function actionableRemedy(Account $account): ?string
    {
        $offered = array_map(
            fn (MetricUnavailableReason $reason): ?string => $reason->remedy(),
            $this->flaggedReasons($account),
        );

        foreach (['reconnect', 'wait'] as $remedy) {
            if (in_array($remedy, $offered, true)) {
                return $remedy;
            }
        }

        return null;
    }

    private function state(Account $account, ?MetricSet $set): CollectionState
    {
        if ($set === null || ! $this->manager->hasDriver($account->social)) {
            return CollectionState::Unsupported;
        }

        if ($account->disconnected_at !== null) {
            return CollectionState::Disconnected;
        }

        if (! in_array($account->social, $this->manager->supported(), true)) {
            return CollectionState::Paused;
        }

        if ($this->lastCollectedAt($account) === null) {
            return CollectionState::NeverCollected;
        }

        return $this->unavailableKeys($account, $set) === []
            ? CollectionState::Ok
            : CollectionState::Partial;
    }

    /**
     * Get why collection is held up. A recorded flag outranks "nothing has been
     * collected yet".
     */
    private function reason(Account $account, CollectionState $state): ?string
    {
        return match ($state) {
            CollectionState::Paused => MetricUnavailableReason::SocialDisabled->value,
            CollectionState::Unsupported => MetricUnavailableReason::NotSupported->value,
            CollectionState::NeverCollected => $this->dominantReason($account)
                ?? MetricUnavailableReason::NotCollectedYet->value,
            CollectionState::Partial => $this->dominantReason($account),
            CollectionState::Disconnected, CollectionState::Ok => null,
        };
    }

    /**
     * Get the reason behind the most flagged metrics, so a banner can name one
     * cause.
     */
    private function dominantReason(Account $account): ?string
    {
        $counts = [];

        foreach ($this->flaggedReasons($account) as $reason) {
            $counts[$reason->value] = ($counts[$reason->value] ?? 0) + 1;
        }

        if ($counts === []) {
            return null;
        }

        arsort($counts);

        return array_key_first($counts);
    }

    /**
     * Get every recorded reason, one per flagged metric.
     *
     * @return list<MetricUnavailableReason>
     */
    private function flaggedReasons(Account $account): array
    {
        $reasons = [];

        foreach ($account->analytics_metric_health ?? [] as $entry) {
            $reason = $entry['reason'] ?? null;

            if (! is_string($reason)) {
                continue;
            }

            $parsed = MetricUnavailableReason::tryFrom($reason);

            if ($parsed !== null) {
                $reasons[] = $parsed;
            }
        }

        return $reasons;
    }

    /**
     * Get when collection last succeeded at either scope.
     *
     * An account may only ever collect one of the two.
     */
    private function lastCollectedAt(Account $account): ?Carbon
    {
        $post = $account->analytics_fetched_at;
        $snapshot = $account->analytics_account_fetched_at;

        if ($post === null || $snapshot === null) {
            return $post ?? $snapshot;
        }

        return $post->gte($snapshot) ? $post : $snapshot;
    }

    /**
     * Get when collection last succeeded for one scope.
     *
     * The account snapshot and the post metrics succeed or fail independently.
     */
    private function collectedAt(Account $account, MetricScope $scope): ?Carbon
    {
        return $scope === MetricScope::Account
            ? $account->analytics_account_fetched_at
            : $account->analytics_fetched_at;
    }

    /**
     * Each metric is checked at its own scope, because Facebook declares
     * `likes` at both.
     *
     * @return list<string>
     */
    private function unavailableKeys(Account $account, MetricSet $set): array
    {
        $keys = [];

        foreach ($set->metrics as $metric) {
            if ($this->health->reasonFor($account, $metric->key, $metric->scope) !== null) {
                $keys[] = $metric->key;
            }
        }

        return $keys;
    }

    /**
     * Get the status one metric should be served with, and why.
     *
     * A metric that can't be trusted is served as null, because a stored zero
     * may mean it was never collected. A recorded flag outranks every other
     * state, and the collection time is read at the metric's own scope.
     *
     * @return array{status: MetricStatus, reason: string|null, remedy: string|null}
     */
    public function forMetric(Account $account, string $key, CollectionState $accountState, MetricScope $scope = MetricScope::Post): array
    {
        $reason = $this->health->reasonFor($account, $key, $scope);

        if ($reason !== null) {
            return [
                'status' => MetricStatus::Unavailable,
                'reason' => $reason->value,
                'remedy' => $reason->remedy(),
            ];
        }

        if ($this->collectedAt($account, $scope) === null) {
            return [
                'status' => MetricStatus::Unavailable,
                'reason' => MetricUnavailableReason::NotCollectedYet->value,
                'remedy' => match ($accountState) {
                    CollectionState::Disconnected => 'reconnect',
                    CollectionState::Paused => null,
                    default => 'wait',
                },
            ];
        }

        if ($accountState === CollectionState::Paused) {
            return [
                'status' => MetricStatus::Paused,
                'reason' => MetricUnavailableReason::SocialDisabled->value,
                'remedy' => null,
            ];
        }

        return ['status' => MetricStatus::Ok, 'reason' => null, 'remedy' => null];
    }
}
