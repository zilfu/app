<?php

namespace App\Services\Posts;

use App\Enums\PostStatus;
use App\Enums\ScheduledCommentStatus;
use App\Enums\WebhookEvent;
use App\Http\Requests\Posts\PostFieldRules;
use App\Jobs\PublishPost;
use App\Models\Media;
use App\Models\Post;
use App\Models\Space;
use App\Models\User;
use App\Services\Media\MediaResolver;
use App\Services\PostQuota;
use App\Services\WebhookDispatcher;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class PostUpdater
{
    public function __construct(
        private MediaResolver $resolver,
        private PostQuota $quota,
        private WebhookDispatcher $webhooks,
    ) {}

    /**
     * Apply a partial update to one post, writing only the keys in
     * `$validated`.
     *
     * The caller has checked that the user may edit the post. Publishing is
     * checked here, because it depends on the payload. `$hasMetadata` says
     * whether settings were sent at all, since validation drops an empty set.
     *
     * @param  array<string, mixed>  $validated
     *
     * @throws \Illuminate\Auth\Access\AuthorizationException
     * @throws \Symfony\Component\HttpKernel\Exception\HttpException
     */
    public function update(Post $post, Space $space, User $user, array $validated, bool $hasMetadata): Post
    {
        if ($post->parent_id !== null && array_key_exists('children', $validated)) {
            abort(422, 'Cannot set thread replies on a child post.');
        }
        $hasAt = array_key_exists('at', $validated);
        $hasIsDraft = array_key_exists('is_draft', $validated);

        $isDraft = $hasIsDraft ? (bool) $validated['is_draft'] : null;

        if ($isDraft === false) {
            Gate::forUser($user)->authorize('publishPosts', $space);
        }

        if ($isDraft === true && $post->status !== PostStatus::Draft) {
            Gate::forUser($user)->authorize('publishPosts', $space);
        }

        $scheduledAt = $hasAt && $validated['at'] !== null
            ? Carbon::createFromTimestampMs($validated['at'])
            : null;
        $publishNow = $isDraft === false && (! $hasAt || $validated['at'] === null);

        if ($publishNow) {
            $scheduledAt = now();
        }

        $statusOverride = match (true) {
            $isDraft === true => PostStatus::Draft,
            $isDraft === false => PostStatus::Scheduled,
            default => null,
        };

        // Refuse before resolving media, which would otherwise leave rows
        // behind. The locked check inside the transaction is the one that
        // counts.
        if ($this->conversionExceedsPostQuota($post, $isDraft)) {
            abort(422, $this->quota->limitMessage($post->account->space->user));
        }

        $resolved = $this->resolver->resolveItems([[
            'social' => $post->account->social,
            'metadata' => $hasMetadata ? ($validated['metadata'] ?? null) : $post->metadata,
            'main' => ['media' => $validated['media'] ?? []],
            'children' => $validated['children'] ?? [],
        ]], $user, $space, $post)[0];

        DB::transaction(function () use ($post, $validated, $statusOverride, $scheduledAt, $isDraft, $hasAt, $hasIsDraft, $hasMetadata, $resolved) {
            // Lock the owner, so two conversions can't both slip past the cap.
            // Other edits don't need to wait for it.
            if ($this->conversionChargesPostQuota($post, $isDraft)) {
                $owner = $post->account->space->user;

                User::query()->whereKey($owner->getKey())->lockForUpdate()->first();

                if ($this->conversionExceedsPostQuota($post, $isDraft)) {
                    abort(422, $this->quota->limitMessage($owner));
                }
            }

            $updates = [];

            if (array_key_exists('content', $validated)) {
                $updates['content'] = $validated['content'] ?? '';
            }

            if ($hasMetadata) {
                $metadata = array_filter($validated['metadata'] ?? [], fn ($v) => $v !== null && $v !== '');

                /**
                 * Replace only the settings, because this column also holds
                 * what publishing wrote: the error, the permalink and the
                 * platform's id.
                 */
                $kept = array_diff_key(
                    $post->metadata ?? [],
                    array_flip(PostFieldRules::metadataKeys()),
                );

                $merged = array_merge($kept, $metadata);
                $updates['metadata'] = $merged ?: null;
            }

            if ($statusOverride !== null) {
                $updates['status'] = $statusOverride;
            }

            if ($hasAt || $hasIsDraft) {
                $updates['scheduled_at'] = $isDraft === true ? null : $scheduledAt;
            }

            if (! empty($updates)) {
                $post->update($updates);
            }

            /**
             * A post that became a Story can't be commented on anymore.
             */
            if ($hasMetadata && $post->isStory()) {
                $post->scheduledComments()
                    ->whereIn('status', [ScheduledCommentStatus::Pending, ScheduledCommentStatus::Skipped])
                    ->update(['status' => ScheduledCommentStatus::Cancelled]);
            }

            $detached = [];

            if (array_key_exists('media', $validated)) {
                $detached = [...$detached, ...$this->detachMedia($post)];
                $this->attachMedia($post, $resolved['main']);
            }

            if (array_key_exists('children', $validated)) {
                foreach ($post->children as $child) {
                    $detached = [...$detached, ...$this->detachMedia($child)];
                    $child->delete();
                }

                foreach ($validated['children'] ?? [] as $index => $child) {
                    $childPost = Post::create([
                        'content' => $child['content'],
                        'status' => $statusOverride ?? $post->status,
                        'order' => $index + 1,
                        'scheduled_at' => $isDraft === true ? null : ($scheduledAt ?? $post->scheduled_at),
                        'cluster_id' => $post->cluster_id,
                        'created_with' => $post->created_with,
                        'parent_id' => $post->id,
                        'user_id' => $post->user_id,
                        'account_id' => $post->account_id,
                    ]);
                    $this->attachMedia($childPost, $resolved['children'][$index] ?? []);
                }
            }

            $this->pruneDetachedMedia($detached);
        });

        if ($publishNow) {
            PublishPost::dispatch($post->fresh());
        }

        if ($isDraft === false && ! $publishNow && $scheduledAt !== null) {
            $this->webhooks->dispatch(WebhookEvent::PostScheduled, $post->account->space, [
                'post_id' => $post->id,
                'cluster_id' => $post->cluster_id,
                'account_id' => $post->account_id,
                'scheduled_at' => $scheduledAt->toIso8601String(),
            ]);
        }

        return $post;
    }

    /**
     * Determine if turning this draft into a counted post would exceed the
     * owner's monthly cap.
     *
     * The cap belongs to the space's owner, not to the post's author.
     */
    private function conversionExceedsPostQuota(Post $post, ?bool $isDraft): bool
    {
        if (! $this->conversionChargesPostQuota($post, $isDraft)) {
            return false;
        }

        return ! $this->quota->canCreatePost($post->account->space->user);
    }

    /**
     * Determine if this update turns a draft into a post that counts toward the
     * quota.
     *
     * Thread replies and drafts from an earlier month don't count.
     */
    private function conversionChargesPostQuota(Post $post, ?bool $isDraft): bool
    {
        if ($isDraft !== false || $post->status !== PostStatus::Draft) {
            return false;
        }

        if ($post->parent_id !== null) {
            return false;
        }

        return $post->created_at >= Carbon::now('UTC')->startOfMonth();
    }

    /**
     * Detach a post's media and return the detached ids.
     *
     * The rows are kept for now, because the update may attach the same ones
     * again.
     *
     * @return list<int>
     */
    private function detachMedia(Post $post): array
    {
        $ids = $post->media()->pluck('id')->all();

        $post->media()->update(['post_id' => null]);

        return $ids;
    }

    /**
     * Delete the detached media that nothing uses anymore.
     *
     * Such rows can't be reached, and would keep their file alive forever. The
     * files are left to `media:prune-objects`.
     *
     * @param  list<int>  $ids
     */
    private function pruneDetachedMedia(array $ids): void
    {
        if ($ids === []) {
            return;
        }

        Media::query()
            ->whereIn('id', $ids)
            ->whereNull('post_id')
            ->whereNull('space_id')
            ->delete();
    }

    /**
     * @param  array<int, \App\Models\Media>  $rows
     */
    private function attachMedia(Post $post, array $rows): void
    {
        foreach ($rows as $media) {
            if ($media->post_id !== null || $media->space_id !== null) {
                $replica = $media->replicate(['id']);
                $replica->post_id = $post->id;
                $replica->space_id = null;
                $replica->save();
            } else {
                $media->update(['post_id' => $post->id]);
            }
        }
    }
}
