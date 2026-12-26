<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property \App\Models\ReviewComment $resource
 */
class ReviewCommentResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'body' => $this->body,
            'author' => [
                'type' => $this->author_name !== null ? 'client' : 'member',
                'name' => $this->author_name ?? ($this->author?->name ?: ($this->author?->email ?? 'Unknown')),
            ],
            'created_at' => $this->created_at,
        ];
    }
}
