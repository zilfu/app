<?php

namespace App\Models;

use App\Enums\InboxCommentStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class InboxComment extends Model
{
    /** @use HasFactory<\Database\Factories\InboxCommentFactory> */
    use HasFactory;

    protected $fillable = [
        'status',
        'account_id',
        'post_id',
        'remote_comment_id',
        'remote_parent_id',
        'thread_root_remote_id',
        'remote_post_id',
        'remote_author_id',
        'author_username',
        'author_name',
        'author_avatar',
        'content',
        'permalink',
        'is_owned_by_me',
        'remote_created_at',
        'latest_activity_at',
        'removed_at',
        'metadata',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => InboxCommentStatus::class,
            'is_owned_by_me' => 'boolean',
            'remote_created_at' => 'datetime',
            'latest_activity_at' => 'datetime',
            'removed_at' => 'datetime',
            'metadata' => 'array',
        ];
    }

    public function account(): BelongsTo
    {
        return $this->belongsTo(Account::class);
    }

    public function post(): BelongsTo
    {
        return $this->belongsTo(Post::class);
    }

    /**
     * @return HasMany<CommentReply, $this>
     */
    public function replies(): HasMany
    {
        return $this->hasMany(CommentReply::class);
    }

    /**
     * Every comment in the same conversation, oldest first.
     *
     * @return HasMany<InboxComment, $this>
     */
    public function threadComments(): HasMany
    {
        return $this->hasMany(InboxComment::class, 'thread_root_remote_id', 'thread_root_remote_id')
            ->orderBy('remote_created_at')
            ->orderBy('id');
    }

    /**
     * Get the comment that stands for its conversation in the inbox: the first
     * one from the other person. It carries the conversation's status.
     */
    public function conversationLead(): ?InboxComment
    {
        return static::query()
            ->where('account_id', $this->account_id)
            ->where('thread_root_remote_id', $this->thread_root_remote_id)
            ->where('is_owned_by_me', false)
            ->orderBy('remote_created_at')
            ->orderBy('id')
            ->first();
    }

    /**
     * Limit the query to one comment per conversation.
     *
     * @param  Builder<InboxComment>  $query
     * @return Builder<InboxComment>
     */
    public function scopeConversationLeads(Builder $query): Builder
    {
        return $query
            ->where('is_owned_by_me', false)
            ->whereNotExists(function ($sub) {
                $sub->selectRaw('1')
                    ->from('inbox_comments as earlier')
                    ->whereColumn('earlier.account_id', 'inbox_comments.account_id')
                    ->whereColumn('earlier.thread_root_remote_id', 'inbox_comments.thread_root_remote_id')
                    ->where('earlier.is_owned_by_me', false)
                    ->where(function ($w) {
                        $w->whereColumn('earlier.remote_created_at', '<', 'inbox_comments.remote_created_at')
                            ->orWhere(function ($tie) {
                                $tie->whereColumn('earlier.remote_created_at', '=', 'inbox_comments.remote_created_at')
                                    ->whereColumn('earlier.id', '<', 'inbox_comments.id');
                            });
                    });
            });
    }
}
