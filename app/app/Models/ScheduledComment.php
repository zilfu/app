<?php

namespace App\Models;

use App\Enums\ScheduledCommentStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ScheduledComment extends Model
{
    /** @use HasFactory<\Database\Factories\ScheduledCommentFactory> */
    use HasFactory;

    protected $fillable = [
        'content',
        'status',
        'delay_minutes',
        'order',
        'scheduled_at',
        'published_at',
        'reply_to_platform_id',
        'metadata',
        'post_id',
        'account_id',
        'user_id',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => ScheduledCommentStatus::class,
            'delay_minutes' => 'integer',
            'order' => 'integer',
            'scheduled_at' => 'datetime',
            'published_at' => 'datetime',
            'metadata' => 'array',
        ];
    }

    /**
     * Schedule the comment, now that its post is live.
     *
     * The post must have a platform id. The delay counts from when it was
     * really published.
     */
    public function arm(): void
    {
        $post = $this->post;

        $this->update([
            'status' => ScheduledCommentStatus::Scheduled,
            'reply_to_platform_id' => $post->metadata['platform_id'] ?? null,
            'scheduled_at' => $post->published_at?->copy()->addMinutes($this->delay_minutes),
        ]);
    }

    public function post(): BelongsTo
    {
        return $this->belongsTo(Post::class);
    }

    public function account(): BelongsTo
    {
        return $this->belongsTo(Account::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
