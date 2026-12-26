<?php

namespace App\Enums\Analytics;

/**
 * What one unit of a metric counts. Metrics with different units must not be
 * added together.
 */
enum MetricUnit: string
{
    /** Unique people. Never added across posts or platforms. */
    case People = 'people';

    /** Deliveries or plays. Can be added within one platform. */
    case Events = 'events';

    /** Deliberate audience actions: likes, comments, shares, saves. */
    case Actions = 'actions';

    /** A plain tally with no audience semantics, e.g. published post count. */
    case Count = 'count';

    /** A derived ratio, already expressed as a percentage. */
    case Ratio = 'ratio';
}
