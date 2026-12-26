<?php

namespace App\Enums\Analytics;

/**
 * Why a metric has no reliable value, as recorded by the driver when it finds
 * out.
 */
enum MetricUnavailableReason: string
{
    /** The token predates the scope this metric needs; a reconnect fixes it. */
    case PermissionMissing = 'permission_missing';

    /** The platform removed the metric; nothing the user can do. */
    case MetricDeprecated = 'metric_deprecated';

    /** The platform is switched off, because its OAuth keys are not set. */
    case SocialDisabled = 'social_disabled';

    /**
     * The platform doesn't report it for this account, and no permission would
     * change that.
     */
    case NotSupported = 'not_supported';

    /** Declared and permitted, but nothing has been collected yet. */
    case NotCollectedYet = 'not_collected_yet';

    /**
     * Get the user's next step, or null when there is nothing to do.
     */
    public function remedy(): ?string
    {
        return match ($this) {
            self::PermissionMissing => 'reconnect',
            self::NotCollectedYet => 'wait',
            self::MetricDeprecated, self::SocialDisabled, self::NotSupported => null,
        };
    }
}
