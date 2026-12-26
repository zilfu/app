<?php

namespace App\Models;

use App\Enums\SpacePermission;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PostReview extends Model
{
    /** @use HasFactory<\Database\Factories\PostReviewFactory> */
    use HasFactory;

    public const DECISION_APPROVED = 'approved';

    public const DECISION_CHANGES_REQUESTED = 'changes_requested';

    protected $fillable = [
        'space_id',
        'post_id',
        'requested_by_user_id',
        'requested_at',
        'decided_by_user_id',
        'decided_by_name',
        'decision',
        'decided_at',
        'publish_now',
        'scheduled_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'requested_at' => 'datetime',
            'decided_at' => 'datetime',
            'scheduled_at' => 'datetime',
            'publish_now' => 'boolean',
        ];
    }

    public function space(): BelongsTo
    {
        return $this->belongsTo(Space::class);
    }

    public function requester(): BelongsTo
    {
        return $this->belongsTo(User::class, 'requested_by_user_id');
    }

    public function decider(): BelongsTo
    {
        return $this->belongsTo(User::class, 'decided_by_user_id');
    }

    public function comments(): HasMany
    {
        return $this->hasMany(ReviewComment::class)->oldest();
    }

    /**
     * The earlier decisions, kept each time the post is submitted again.
     */
    public function rounds(): HasMany
    {
        return $this->hasMany(ReviewRound::class)->oldest();
    }

    /**
     * The reviewed post, which is the first one of a thread.
     */
    public function post(): BelongsTo
    {
        return $this->belongsTo(Post::class);
    }

    public function isPending(): bool
    {
        return $this->decision === null;
    }

    /**
     * Get who may approve this review: the space's owner and the members with
     * the permission.
     *
     * @return Collection<int, User>
     */
    public function approvers(): Collection
    {
        $space = $this->space()->with('user')->first();

        if ($space === null) {
            return new Collection;
        }

        $approvers = new Collection;

        if ($space->user !== null) {
            $approvers->push($space->user);
        }

        foreach ($space->reachableMembers() as $member) {
            if ($member->pivot->permissions?->contains(SpacePermission::ApprovePosts)) {
                $approvers->push($member);
            }
        }

        return $approvers->unique('id')->values();
    }

    /**
     * Get who is told about new comments: the requester and every staff member
     * who commented. People who can no longer open the space are left out.
     *
     * @return Collection<int, User>
     */
    public function participants(): Collection
    {
        $this->loadMissing(['requester', 'comments.author']);

        $users = new Collection;

        if ($this->requester !== null) {
            $users->push($this->requester);
        }

        foreach ($this->comments as $comment) {
            if ($comment->author !== null) {
                $users->push($comment->author);
            }
        }

        return $users->unique('id')
            ->filter(fn (User $user): bool => $this->space?->isAccessibleBy($user) ?? false)
            ->values();
    }
}
