<?php

namespace App\Services\Analytics\Drivers;

use App\Contracts\AccountAnalyticsDriver;
use App\Contracts\AnalyticsDriver;
use App\Contracts\DescribesMetrics;
use App\Enums\Analytics\MetricRole;
use App\Enums\Analytics\MetricUnit;
use App\Models\Account;
use App\Services\Analytics\Metrics\InteractionsDefinition;
use App\Services\Analytics\Metrics\MetricDefinition;
use App\Services\Analytics\Metrics\MetricSet;
use App\Services\Analytics\ReportsAnalyticsFailures;
use App\Services\Bluesky\IdentityResolver;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Http;

/**
 * Reads Bluesky's public counts, which need no token, so accounts connected
 * before this existed don't have to reconnect.
 */
class BlueskyAnalyticsDriver implements AccountAnalyticsDriver, AnalyticsDriver, DescribesMetrics
{
    use ReportsAnalyticsFailures;

    /**
     * The most posts Bluesky takes in one request.
     */
    private const POSTS_PER_REQUEST = 25;

    private const ACCOUNT_METRIC_MAP = [
        'followersCount' => 'followers',
        'followsCount' => 'following',
        'postsCount' => 'posts',
    ];

    private const METRIC_MAP = [
        'likeCount' => 'likes',
        'replyCount' => 'replies',
        'repostCount' => 'reposts',
        'quoteCount' => 'quotes',
        'bookmarkCount' => 'bookmarks',
    ];

    public function __construct(private readonly IdentityResolver $identities) {}

    /**
     * There is no audience metric, and so no engagement rate: Bluesky shows a
     * post's views only to its author, which takes a permission we don't ask
     * for.
     */
    public function metricSet(Account $account): MetricSet
    {
        return new MetricSet(
            social: 'bluesky',
            metrics: [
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
                    definition: 'Direct replies to this post. Replies to other replies are not included.',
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
                    key: 'bookmarks',
                    label: 'Bookmarks',
                    definition: 'Times this post was saved to a private bookmark list. Bluesky counts the saves, but never shows who made them.',
                    unit: MetricUnit::Actions,
                    role: MetricRole::Interaction,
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
                    key: 'posts',
                    label: 'Posts',
                    definition: 'Total posts on this profile, including replies and anything published outside Zilfu.',
                    unit: MetricUnit::Count,
                ),
            ],
            interactions: InteractionsDefinition::components(
                keys: ['likes', 'replies', 'reposts', 'quotes', 'bookmarks'],
                label: 'Interactions',
                definition: 'Likes, replies, reposts, quotes and bookmarks added together. Bluesky reports no total of its own, so this is summed from the parts.',
            ),
        );
    }

    /**
     * Bluesky leaves out the posts it can't show, such as deleted ones. They
     * keep their last numbers.
     */
    public function fetch(Account $account, Collection $posts): array
    {
        $byUri = $posts
            ->filter(fn ($post) => filled($post->metadata['platform_id'] ?? null))
            ->keyBy(fn ($post) => $post->metadata['platform_id']);

        $results = [];

        foreach ($byUri->keys()->chunk(self::POSTS_PER_REQUEST) as $chunk) {
            try {
                $response = Http::connectTimeout(5)
                    ->timeout(20)
                    ->get($this->postsUrl($chunk))
                    ->throw()
                    ->json();
            } catch (\Throwable $e) {
                $this->reportFailure($e);

                continue;
            }

            foreach ($response['posts'] ?? [] as $view) {
                $post = $byUri->get($view['uri'] ?? '');
                $metrics = $this->read($view, self::METRIC_MAP);

                if ($post && $metrics !== []) {
                    $results[$post->id] = $metrics;
                }
            }
        }

        return $results;
    }

    public function fetchAccountMetrics(Account $account): array
    {
        try {
            $profile = $this->identities->profile($account->sid);
        } catch (\Throwable $e) {
            $this->reportFailure($e);

            return [];
        }

        return $this->read($profile ?? [], self::ACCOUNT_METRIC_MAP);
    }

    /**
     * Bluesky wants the parameter repeated under one name, not as the indexed
     * array that PHP would send.
     *
     * @param  Collection<int, string>  $uris
     */
    private function postsUrl(Collection $uris): string
    {
        return IdentityResolver::PUBLIC_API_URL.'/app.bsky.feed.getPosts?'
            .$uris->map(fn (string $uri): string => 'uris='.rawurlencode($uri))->implode('&');
    }

    /**
     * @param  array<string, mixed>  $view
     * @param  array<string, string>  $map
     * @return array<string, int>
     */
    private function read(array $view, array $map): array
    {
        $metrics = [];

        foreach ($map as $field => $key) {
            if (isset($view[$field])) {
                $metrics[$key] = (int) $view[$field];
            }
        }

        return $metrics;
    }
}
