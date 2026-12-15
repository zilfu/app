<?php

namespace App\Models;

use App\Enums\InboxCommentKind;
use App\Enums\InboxCommentStatus;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

class InboxComment extends Model
{
    /** @use HasFactory<\Database\Factories\InboxCommentFactory> */
    use HasFactory;

    protected $fillable = [
        'status',
        'kind',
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
            'kind' => InboxCommentKind::class,
            'is_owned_by_me' => 'boolean',
            'remote_created_at' => 'datetime',
            'latest_activity_at' => 'datetime',
            'removed_at' => 'datetime',
            'metadata' => 'array',
        ];
    }

    /**
     * How long after a person's last message Instagram and Messenger accept a
     * reply. The 7-day human agent tag needs its own app review, so it isn't
     * used.
     */
    public const MESSAGE_REPLY_WINDOW_HOURS = 24;

    public function isMessage(): bool
    {
        return $this->kind === InboxCommentKind::Message;
    }

    /**
     * When the platform stops accepting replies in this message conversation,
     * counted from the person's newest message. Null for comments.
     */
    public function messageReplyWindowEndsAt(): ?CarbonInterface
    {
        if (! $this->isMessage()) {
            return null;
        }

        $lastInbound = $this->relationLoaded('threadComments')
            ? $this->threadComments->where('is_owned_by_me', false)->max('remote_created_at')
            : static::query()
                ->where('account_id', $this->account_id)
                ->where('thread_root_remote_id', $this->thread_root_remote_id)
                ->where('is_owned_by_me', false)
                ->max('remote_created_at');

        return $lastInbound === null
            ? null
            : Carbon::parse($lastInbound)->addHours(self::MESSAGE_REPLY_WINDOW_HOURS);
    }

    /**
     * Whether a reply to this message conversation would still be accepted.
     */
    public function canReplyToMessage(): bool
    {
        return $this->messageReplyWindowEndsAt()?->isFuture() ?? false;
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
     * Every comment in the same conversation — both sides of the back-and-forth,
     * including replies we made directly in the platform app — matched by the
     * shared thread root id and ordered oldest-first. Threads remote ids are
     * globally unique, so no extra account scoping is needed.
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
     * The single comment that represents a conversation in the inbox: the
     * earliest message from the other person in the thread. This is what carries
     * the conversation's status and is the one row we list — deliberately the
     * first *inbound* message, so a thread that opens with one of our own
     * comments (e.g. a first comment) still surfaces when someone replies.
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
     * Limit to the one lead comment per conversation: an inbound comment with no
     * earlier inbound sibling in the same thread.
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
