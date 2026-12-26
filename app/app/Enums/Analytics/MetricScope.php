<?php

namespace App\Enums\Analytics;

/**
 * Whether a metric describes one post or the whole account.
 *
 * Facebook uses `likes` for both: the Like reactions on a post, and the Page's
 * fans.
 */
enum MetricScope: string
{
    case Post = 'post';
    case Account = 'account';
}
