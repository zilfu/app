<?php

namespace App\Http\Resources;

use App\Models\Post;
use App\Models\PostReview;
use App\Models\ReviewComment;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * A review as a client sees it through an approval link.
 *
 * The page is public, so it only holds what gets published and what the client
 * wrote. The team's own comments stay out.
 *
 * @mixin PostReview
 */
class ClientReviewResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'version' => self::version($this->resource),
            'publish_now' => $this->publish_now,
            'scheduled_at' => $this->scheduled_at,
            'feedback' => $this->comments
                ->filter(fn (ReviewComment $comment): bool => $comment->author_name !== null)
                ->map(fn (ReviewComment $comment): array => $comment->only('id', 'author_name', 'body'))
                ->values()
                ->all(),
            'post' => [
                'id' => $this->post->id,
                'content' => $this->post->content,
                'type' => PostResource::type($this->post->media),
                // Tells a Story apart.
                'metadata' => ['post_type' => $this->post->metadata['post_type'] ?? null],
                'account' => $this->post->account->only('display_name', 'handler', 'social', 'avatar'),
                'media' => MediaResource::collection($this->post->media)->resolve($request),
                'children' => $this->post->children->map(fn (Post $child): array => [
                    'id' => $child->id,
                    'content' => $child->content,
                    'media' => MediaResource::collection($child->media)->resolve($request),
                ])->all(),
                'scheduled_comments' => $this->post->scheduledComments
                    ->map(fn ($comment): array => $comment->only('id', 'content'))
                    ->all(),
            ],
        ];
    }

    /**
     * Get what identifies this submission. A post can't change while it waits,
     * so sending it again is the only way to alter what the client saw.
     */
    public static function version(PostReview $review): string
    {
        return $review->id.'-'.$review->requested_at?->getTimestamp();
    }
}
