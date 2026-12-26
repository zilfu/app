<?php

namespace App\Http\Resources\Analytics;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * One account's published posts for a range, as the page receives them.
 *
 * The docblocks below become the API documentation and the SDK's types, so they
 * must be exact about null.
 *
 * @property array<string, mixed> $resource
 */
class AccountPostsResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            /** The payload contract version, e.g. `analytics.v2`. Shared with the report; the URL is never versioned. */
            'contract' => (string) $this->resource['contract'],
            /** The account whose posts these are. */
            'account' => $this->account(),
            /** The window the posts were published in, and its timezone. */
            'range' => $this->range(),
            /** Whether collection is ok, partial, paused, disconnected, unsupported or has never run. */
            'collection' => $this->collectionStatus(),
            /** The ordering that was applied, and every key this account can be ordered by. */
            'sort' => $this->sort(),
            /** The metric columns this platform declares, in catalogue order, each with its own health. */
            'columns' => $this->columns(),
            /** One row per post on this page. */
            'data' => $this->data(),
            /** Where this page sits in the range's posts. */
            'meta' => $this->meta(),
        ];
    }

    /**
     * The account whose posts these are.
     *
     * @return array{id: int, social: string, display_name: string, handler: string|null, avatar: string|null, disconnected_at: string|null}
     */
    private function account(): array
    {
        return $this->resource['account'];
    }

    /**
     * @return array{from: string, to: string, timezone: string, days: int, previous_from: string, previous_to: string}
     */
    private function range(): array
    {
        return $this->resource['range'];
    }

    /**
     * @return array{state: string, reason: string|null, remedy: string|null, last_collected_at: string|null, cadence_hours: int, polling_window_days: int}
     */
    private function collectionStatus(): array
    {
        return $this->resource['collection'];
    }

    /**
     * @return array{key: string, direction: string, options: list<array{key: string, label: string, sortable: bool, reason: string|null}>}
     */
    private function sort(): array
    {
        return $this->resource['sort'];
    }

    /**
     * @return list<array{key: string, label: string, definition: string, unit: string, headline: bool, status: string, reason: string|null}>
     */
    private function columns(): array
    {
        return $this->resource['columns'];
    }

    /**
     * Get one row per post, in the requested order.
     *
     * `source` describes this post: `native` when it carried the platform's own
     * total, `summed` when its parts were added up.
     *
     * @return list<array{post_id: int, published_at: string|null, permalink: string|null, imported: bool, excerpt: string, thumbnail: string|null, metrics: array<string, array{value: int|null, status: string, reason: string|null}>, interactions: array{total: int|null, source: string, components: array<string, int>|null, status: string, reason: string|null}}>
     */
    private function data(): array
    {
        return $this->resource['data'];
    }

    /**
     * @return array{current_page: int, last_page: int, per_page: int, total: int}
     */
    private function meta(): array
    {
        return $this->resource['meta'];
    }
}
