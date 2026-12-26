<?php

namespace App\Models;

use App\Enums\PostCreatedWith;
use App\Enums\PostStatus;
use App\Services\Posts\FirstPostReporter;
use App\Support\Story;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Relations\MorphMany;

class Post extends Model
{
    /** @use HasFactory<\Database\Factories\PostFactory> */
    use HasFactory;

    protected static function booted(): void
    {
        static::created(function (Post $post) {
            app(FirstPostReporter::class)->report($post);
        });
    }

    protected $fillable = [
        'created_with',
        'content',
        'status',
        'order',
        'scheduled_at',
        'published_at',
        'platform_unavailable_at',
        'comments_synced_at',
        'metadata',
        'analytics',
        'cluster_id',
        'parent_id',
        'user_id',
        'account_id',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'created_with' => PostCreatedWith::class,
            'status' => PostStatus::class,
            'scheduled_at' => 'datetime',
            'published_at' => 'datetime',
            'platform_unavailable_at' => 'datetime',
            'comments_synced_at' => 'datetime',
            'metadata' => 'array',
            'analytics' => 'array',
        ];
    }

    /**
     * Published posts with collected analytics.
     *
     * Drivers can store an empty array, which isn't a measurement. It is
     * compared as text because PostgreSQL can't compare `json` columns, and the
     * tests run on SQLite.
     *
     * @param  \Illuminate\Database\Eloquent\Builder<Post>  $query
     */
    public function scopeAnalyticsEligible(\Illuminate\Database\Eloquent\Builder $query): void
    {
        $query->where('status', PostStatus::Published)
            ->whereNotNull('published_at')
            ->whereNotNull('analytics')
            ->whereRaw("CAST(analytics AS TEXT) <> '[]'");
    }

    /**
     * Posts published inside a reporting window.
     *
     * The dates must be converted to UTC, because Laravel binds them without
     * their timezone.
     *
     * @param  \Illuminate\Database\Eloquent\Builder<Post>  $query
     */
    public function scopePublishedBetween(\Illuminate\Database\Eloquent\Builder $query, Carbon $from, Carbon $to): void
    {
        $query->whereBetween('published_at', [$from->copy()->utc(), $to->copy()->utc()]);
    }

    /**
     * Posts that aren't Stories.
     *
     * A Story is gone after 24 hours, and the networks don't answer for its id
     * the way they do for a post's.
     *
     * @param  \Illuminate\Database\Eloquent\Builder<Post>  $query
     */
    public function scopeWithoutStories(\Illuminate\Database\Eloquent\Builder $query): void
    {
        $query->where(fn ($query) => $query
            ->whereNull('metadata->post_type')
            ->orWhere('metadata->post_type', '!=', Story::POST_TYPE)
            ->orWhereRelation('account', fn ($account) => $account->whereNotIn('social', Story::SOCIALS)));
    }

    public function isStory(): bool
    {
        return Story::is($this->account?->social, $this->metadata);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function account(): BelongsTo
    {
        return $this->belongsTo(Account::class);
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(Post::class, 'parent_id');
    }

    public function children(): HasMany
    {
        return $this->hasMany(Post::class, 'parent_id')->orderBy('order');
    }

    public function scheduledComments(): HasMany
    {
        return $this->hasMany(ScheduledComment::class);
    }

    public function inboxComments(): HasMany
    {
        return $this->hasMany(InboxComment::class);
    }

    public function media(): HasMany
    {
        return $this->hasMany(Media::class)->orderBy('order');
    }

    public function review(): HasOne
    {
        return $this->hasOne(PostReview::class);
    }

    /** @return MorphMany<MetricSnapshot, $this> */
    public function snapshots(): MorphMany
    {
        return $this->morphMany(MetricSnapshot::class, 'subject');
    }
}
