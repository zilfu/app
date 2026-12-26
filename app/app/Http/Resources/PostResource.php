<?php

namespace App\Http\Resources;

use App\Enums\Analytics\MetricScope;
use App\Models\Media;
use App\Services\Analytics\AnalyticsManager;
use App\Services\Analytics\Metrics\MetricDefinition;
use App\Services\Analytics\Reporting\CollectionStatus;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PostResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'content' => $this->content,
            'created_with' => $this->created_with,
            'status' => $this->status,
            'order' => $this->order,
            'scheduled_at' => $this->scheduled_at,
            'published_at' => $this->published_at,
            'metadata' => $this->metadata,
            'type' => $this->whenLoaded('media', fn () => self::type($this->media)),
            'cluster_id' => $this->cluster_id,
            'parent_id' => $this->parent_id,
            'user_id' => $this->user_id,
            'account_id' => $this->account_id,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
            'analytics' => $this->analytics,
            'analytics_metrics' => $this->whenLoaded('account', fn (): array => $this->analyticsMetrics()),
            'account' => new AccountResource($this->whenLoaded('account')),
            'children' => PostResource::collection($this->whenLoaded('children')),
            'scheduled_comments' => ScheduledCommentResource::collection($this->whenLoaded('scheduledComments')),
            'media' => MediaResource::collection($this->whenLoaded('media')),
            'review' => $this->whenLoaded('review', fn () => $this->review ? new PostReviewResource($this->review) : null),
        ];
    }

    /**
     * Get what kind of post its media make it.
     *
     * @param  Collection<int, Media>  $media
     */
    public static function type(Collection $media): string
    {
        return match (true) {
            $media->count() > 1 => 'carousel',
            $media->count() === 1 => $media->first()->type->value,
            default => 'text',
        };
    }

    /**
     * Get the post's metrics, named and checked like those on the analytics
     * page.
     *
     * A metric that can't be trusted is null, even when a number is stored, and
     * its status says why. The raw `analytics` stays because the API publishes
     * it.
     *
     * @return list<array{key: string, label: string, value: int|float|null, status: string, reason: string|null}>
     */
    private function analyticsMetrics(): array
    {
        $set = app(AnalyticsManager::class)->metricSet($this->account);

        if ($set === null) {
            return [];
        }

        $collection = app(CollectionStatus::class);
        $state = $collection->for($this->account, $set)['state'];

        return array_map(function (MetricDefinition $metric) use ($collection, $state): array {
            $health = $collection->forMetric($this->account, $metric->key, $state, MetricScope::Post);

            return [
                'key' => $metric->key,
                'label' => $metric->label,
                'value' => $health['status']->servesValue()
                    ? $this->analytics[$metric->key] ?? null
                    : null,
                'status' => $health['status']->value,
                'reason' => $health['reason'],
            ];
        }, $set->postMetrics());
    }
}
