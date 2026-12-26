<?php

namespace App\Services\Comments;

use App\Enums\CommentReplyStatus;
use App\Enums\InboxCommentStatus;
use App\Models\Account;
use App\Models\CommentReply;
use App\Models\InboxComment;
use App\Models\Post;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Collection;

class InboxCommentWriter
{
    /** @var list<string> */
    private const PERSISTED_COLUMNS = [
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
        'created_at',
        'updated_at',
    ];

    /**
     * Create or update an inbound comment.
     *
     * Safe when the same comment is delivered twice at once:
     * `wasRecentlyCreated` is true only for the call that created the row.
     *
     * @param  array<string, mixed>  $row
     */
    public function store(Account $account, ?Post $post, array $row): InboxComment
    {
        $key = [
            'account_id' => $account->id,
            'remote_comment_id' => (string) $row['remote_comment_id'],
        ];

        $threadRoot = $this->resolveThreadRoot($account, $row);

        $existing = InboxComment::query()->where($key)->first();

        if ($existing !== null) {
            $this->applyUpdate($existing, $post, $row, $threadRoot);
            $comment = $existing;
        } else {
            try {
                $comment = InboxComment::query()->create(
                    $this->createAttributes($account, $post, $row, $threadRoot),
                );
            } catch (UniqueConstraintViolationException) {
                $comment = InboxComment::query()->where($key)->firstOrFail();
                $this->applyUpdate($comment, $post, $row, $threadRoot);
            }
        }

        // A reply can arrive before its parent, so move the waiting ones into
        // this thread.
        $this->regroupDescendants($account, (string) $row['remote_comment_id'], $threadRoot);

        $this->settleThread($account, $threadRoot);

        return $comment;
    }

    /**
     * @param  iterable<int, array<string, mixed>>  $rows
     * @return Collection<int, InboxComment>
     */
    public function storeMany(Account $account, Post $post, iterable $rows): Collection
    {
        return $this->storeReconciliations($account, [[
            'post' => $post,
            'rows' => $rows,
        ]])->get($post->id, collect());
    }

    /**
     * Store the comments of several posts, without repeating the same reads and
     * repairs for each. A single event goes through store().
     *
     * @param  iterable<int, array{post: Post, rows: iterable<int, array<string, mixed>>}>  $reconciliations
     * @return Collection<int, Collection<int, InboxComment>> Comments keyed by post id.
     */
    public function storeReconciliations(Account $account, iterable $reconciliations): Collection
    {
        $items = collect($reconciliations)
            ->flatMap(function (array $reconciliation): Collection {
                return collect($reconciliation['rows'])->map(fn (array $row): array => [
                    'post' => $reconciliation['post'],
                    'row' => $row,
                ]);
            })
            ->sortBy(fn (array $item) => $item['row']['remote_created_at'] ?? '')
            ->reverse()
            ->unique(fn (array $item) => (string) $item['row']['remote_comment_id'])
            ->reverse()
            ->values();

        if ($items->isEmpty()) {
            return collect();
        }

        $rows = $items->pluck('row');
        $postByRemoteId = $items->mapWithKeys(fn (array $item): array => [
            (string) $item['row']['remote_comment_id'] => $item['post'],
        ]);

        $remoteIds = $rows
            ->map(fn (array $row) => (string) $row['remote_comment_id'])
            ->all();

        $commentsByRemoteId = InboxComment::query()
            ->where('account_id', $account->id)
            ->whereIn('remote_comment_id', $remoteIds)
            ->get()
            ->keyBy('remote_comment_id');

        $parentIds = $rows
            ->filter(function (array $row): bool {
                $parentId = isset($row['remote_parent_id']) ? (string) $row['remote_parent_id'] : '';
                $postId = isset($row['remote_post_id']) ? (string) $row['remote_post_id'] : '';

                return $parentId !== '' && ($postId === '' || $parentId !== $postId);
            })
            ->map(fn (array $row) => (string) $row['remote_parent_id'])
            ->unique()
            ->values();

        $knownParents = $parentIds->isEmpty()
            ? collect()
            : InboxComment::query()
                ->where('account_id', $account->id)
                ->whereIn('remote_comment_id', $parentIds)
                ->get(['remote_comment_id', 'thread_root_remote_id']);

        $rootByRemoteId = [];

        foreach ($knownParents->concat($commentsByRemoteId) as $knownComment) {
            $rootByRemoteId[$knownComment->remote_comment_id] = $knownComment->thread_root_remote_id
                ?? $knownComment->remote_comment_id;
        }

        $unknownParentIds = $parentIds
            ->reject(fn (string $parentId): bool => isset($rootByRemoteId[$parentId]))
            ->values();
        $anchorRootByParentId = $this->loadAnchorRoots($account, $unknownParentIds);
        $resolvedRoots = $this->resolveThreadRootsFromMaps($rows, $rootByRemoteId, $anchorRootByParentId);

        $storedByPostId = collect();
        $dirtyComments = collect();
        $touchedRoots = [];
        $processedRoots = [];

        foreach ($rows as $row) {
            $remoteId = (string) $row['remote_comment_id'];
            $threadRoot = $resolvedRoots[$remoteId];
            $post = $postByRemoteId->get($remoteId);
            $comment = $commentsByRemoteId->get($remoteId);

            if ($comment === null) {
                try {
                    $comment = InboxComment::query()->create($this->createAttributes($account, $post, $row, $threadRoot));
                } catch (UniqueConstraintViolationException) {
                    $comment = InboxComment::query()
                        ->where('account_id', $account->id)
                        ->where('remote_comment_id', $remoteId)
                        ->firstOrFail();
                    $this->fillUpdate($comment, $post, $row, $threadRoot);
                }
            } else {
                $this->rememberRoot($touchedRoots, $comment->thread_root_remote_id);
                $this->fillUpdate($comment, $post, $row, $threadRoot);
            }

            if ($comment->isDirty()) {
                $dirtyComments->put($remoteId, $comment);
            }

            $commentsByRemoteId->put($remoteId, $comment);
            $processedRoots[$remoteId] = $threadRoot;
            $this->rememberRoot($touchedRoots, $threadRoot);
            $storedByPostId->put(
                $post->id,
                $storedByPostId->get($post->id, collect())->push($comment),
            );
        }

        $this->persistDirtyComments($dirtyComments);

        foreach ($this->regroupDescendantsMany($account, $processedRoots) as $root) {
            $this->rememberRoot($touchedRoots, $root);
        }

        $this->settleThreads($account, array_keys($touchedRoots));

        return $storedByPostId;
    }

    /**
     * Move the direct and indirect replies to a comment into its thread.
     */
    private function regroupDescendants(Account $account, string $parentRemoteId, string $root): void
    {
        $queue = [$parentRemoteId];
        $guard = 0;

        while ($queue !== [] && $guard++ < 500) {
            $current = array_shift($queue);

            $children = InboxComment::query()
                ->where('account_id', $account->id)
                ->where('remote_parent_id', $current)
                ->where('thread_root_remote_id', '!=', $root)
                ->get(['id', 'remote_comment_id']);

            foreach ($children as $child) {
                $child->update(['thread_root_remote_id' => $root]);
                $queue[] = $child->remote_comment_id;
            }
        }
    }

    /**
     * Move the replies to every processed comment into their threads, one level
     * at a time.
     *
     * @param  array<string, string>  $parentRoots
     * @return list<string>
     */
    private function regroupDescendantsMany(Account $account, array $parentRoots): array
    {
        $frontier = $parentRoots;
        $visited = array_fill_keys(array_keys($parentRoots), true);
        $dirtyComments = collect();
        $touchedRoots = [];
        $guard = 0;

        while ($frontier !== [] && $guard++ < 500) {
            $children = InboxComment::query()
                ->where('account_id', $account->id)
                ->whereIn('remote_parent_id', array_keys($frontier))
                ->get();
            $next = [];

            foreach ($children as $child) {
                $remoteId = (string) $child->remote_comment_id;

                if (isset($visited[$remoteId])) {
                    continue;
                }

                $visited[$remoteId] = true;
                $root = $frontier[(string) $child->remote_parent_id];

                if ($child->thread_root_remote_id === $root) {
                    continue;
                }

                $this->rememberRoot($touchedRoots, $child->thread_root_remote_id);
                $this->rememberRoot($touchedRoots, $root);
                $child->thread_root_remote_id = $root;
                $dirtyComments->put($remoteId, $child);
                $next[$remoteId] = $root;
            }

            $frontier = $next;
        }

        $this->persistDirtyComments($dirtyComments);

        return array_keys($touchedRoots);
    }

    /**
     * Get the comment a conversation starts from.
     *
     * A comment on the post starts its own. When the parent isn't stored yet,
     * so does the reply, until the parent arrives.
     *
     * @param  array<string, mixed>  $row
     */
    private function resolveThreadRoot(Account $account, array $row): string
    {
        $self = (string) $row['remote_comment_id'];
        $parentId = isset($row['remote_parent_id']) ? (string) $row['remote_parent_id'] : '';
        $postId = isset($row['remote_post_id']) ? (string) $row['remote_post_id'] : '';

        if ($parentId === '' || ($postId !== '' && $parentId === $postId)) {
            return $self;
        }

        $parent = InboxComment::query()
            ->where('account_id', $account->id)
            ->where('remote_comment_id', $parentId)
            ->first(['remote_comment_id', 'thread_root_remote_id']);

        if ($parent !== null) {
            return $parent->thread_root_remote_id ?? $parent->remote_comment_id;
        }

        // The parent may be a reply sent from Zilfu, which Threads sends no
        // webhook for. Use the comment that reply answered.
        $anchor = CommentReply::query()
            ->where('account_id', $account->id)
            ->where('metadata->platform_id', $parentId)
            ->first()?->inboxComment;

        if ($anchor !== null) {
            return $anchor->thread_root_remote_id ?? $anchor->remote_comment_id;
        }

        return $self;
    }

    /**
     * @param  Collection<int, array<string, mixed>>  $rows
     * @param  array<string, string>  $rootByRemoteId
     * @param  array<string, string>  $anchorRootByParentId
     * @return array<string, string>
     */
    private function resolveThreadRootsFromMaps(
        Collection $rows,
        array $rootByRemoteId,
        array $anchorRootByParentId,
    ): array {
        $rowsByRemoteId = $rows->keyBy(fn (array $row): string => (string) $row['remote_comment_id']);
        $resolvedRoots = [];
        $resolving = [];

        $resolve = function (string $remoteId) use (
            &$resolve,
            &$resolvedRoots,
            &$resolving,
            $rowsByRemoteId,
            $rootByRemoteId,
            $anchorRootByParentId,
        ): string {
            if (isset($resolvedRoots[$remoteId])) {
                return $resolvedRoots[$remoteId];
            }

            if (isset($resolving[$remoteId])) {
                return $remoteId;
            }

            $row = $rowsByRemoteId->get($remoteId);

            if ($row === null) {
                return $rootByRemoteId[$remoteId] ?? $anchorRootByParentId[$remoteId] ?? $remoteId;
            }

            $resolving[$remoteId] = true;
            $parentId = isset($row['remote_parent_id']) ? (string) $row['remote_parent_id'] : '';
            $postId = isset($row['remote_post_id']) ? (string) $row['remote_post_id'] : '';

            if ($parentId === '' || ($postId !== '' && $parentId === $postId)) {
                $root = $remoteId;
            } elseif ($rowsByRemoteId->has($parentId)) {
                $root = $resolve($parentId);
            } else {
                $root = $rootByRemoteId[$parentId] ?? $anchorRootByParentId[$parentId] ?? $remoteId;
            }

            unset($resolving[$remoteId]);

            return $resolvedRoots[$remoteId] = $root;
        };

        foreach ($rowsByRemoteId->keys() as $remoteId) {
            $resolve((string) $remoteId);
        }

        return $resolvedRoots;
    }

    /**
     * @param  Collection<int, string>  $parentIds
     * @return array<string, string>
     */
    private function loadAnchorRoots(Account $account, Collection $parentIds): array
    {
        if ($parentIds->isEmpty()) {
            return [];
        }

        $roots = [];
        $replies = CommentReply::query()
            ->with('inboxComment:id,remote_comment_id,thread_root_remote_id')
            ->where('account_id', $account->id)
            ->whereIn('metadata->platform_id', $parentIds)
            ->get(['id', 'inbox_comment_id', 'metadata']);

        foreach ($replies as $reply) {
            $parentId = $reply->metadata['platform_id'] ?? null;
            $anchor = $reply->inboxComment;

            if ($parentId === null || $anchor === null || isset($roots[$parentId])) {
                continue;
            }

            $roots[$parentId] = $anchor->thread_root_remote_id ?? $anchor->remote_comment_id;
        }

        return $roots;
    }

    /**
     * Update the conversation's status and latest activity on its first inbound
     * comment.
     *
     * It is Open when their latest comment is unanswered, and Replied when ours
     * is the newest. An archived conversation reopens only for a new inbound
     * comment.
     */
    private function settleThread(Account $account, string $threadRoot): void
    {
        $this->settleThreads($account, [$threadRoot]);
    }

    /** @param  list<string>  $threadRoots */
    private function settleThreads(Account $account, array $threadRoots): void
    {
        $threadRoots = array_values(array_unique(array_filter(
            $threadRoots,
            fn (string $threadRoot): bool => $threadRoot !== '',
        )));

        if ($threadRoots === []) {
            return;
        }

        $commentsByRoot = InboxComment::query()
            ->where('account_id', $account->id)
            ->whereIn('thread_root_remote_id', $threadRoots)
            ->get()
            ->groupBy('thread_root_remote_id');

        $commentIds = $commentsByRoot->flatten(1)->pluck('id');
        $repliesByCommentId = $commentIds->isEmpty()
            ? collect()
            : CommentReply::query()
                ->whereIn('inbox_comment_id', $commentIds)
                ->whereIn('status', [
                    CommentReplyStatus::Draft,
                    CommentReplyStatus::Processing,
                    CommentReplyStatus::Published,
                ])
                ->get(['inbox_comment_id', 'metadata', 'published_at', 'created_at'])
                ->groupBy('inbox_comment_id');
        $dirtyLeads = collect();

        foreach ($commentsByRoot as $comments) {
            $lead = $comments->where('is_owned_by_me', false)
                ->sortBy([['remote_created_at', 'asc'], ['id', 'asc']])
                ->first();

            if ($lead === null) {
                continue;
            }

            $ownedRemoteIds = $comments->where('is_owned_by_me', true)->pluck('remote_comment_id')->all();

            $lastInbound = $comments->where('is_owned_by_me', false)->max('remote_created_at');

            $threadReplies = $comments->flatMap(
                fn (InboxComment $comment) => $repliesByCommentId->get($comment->id, collect()),
            );
            $lastOwned = $comments->where('is_owned_by_me', true)
                ->pluck('remote_created_at')
                ->push($this->latestAppReplyAt($threadReplies, $ownedRemoteIds))
                ->filter()
                ->max();

            $weSpokeLast = $lastOwned !== null && ($lastInbound === null || $lastOwned >= $lastInbound);

            if ($lead->status === InboxCommentStatus::Archived) {
                // Archive stays put on a plain reconcile, but a genuinely new inbound
                // turn (newer than anything we'd already settled) reopens it so it
                // can't be missed.
                $hasNewInbound = $lastInbound !== null
                    && ($lead->latest_activity_at === null || $lastInbound > $lead->latest_activity_at);

                if ($hasNewInbound) {
                    $lead->status = InboxCommentStatus::Open;
                }
            } else {
                $lead->status = $weSpokeLast ? InboxCommentStatus::Replied : InboxCommentStatus::Open;
            }

            // A reply that arrived by webhook has no post, so copy it from
            // another comment in the thread.
            if ($lead->post_id === null) {
                $siblingPostId = $comments->pluck('post_id')->filter()->first();

                if ($siblingPostId !== null) {
                    $lead->post_id = $siblingPostId;
                }
            }

            $lead->latest_activity_at = collect([$comments->max('remote_created_at'), $lastOwned])->filter()->max();

            if ($lead->isDirty()) {
                $dirtyLeads->put($lead->id, $lead);
            }
        }

        $this->persistDirtyComments($dirtyLeads);
    }

    /**
     * Get when we last replied from Zilfu, ignoring replies the platform has
     * already sent back.
     *
     * Those carry the platform's own time, which is the one to trust.
     *
     * @param  Collection<int, CommentReply>  $replies
     * @param  array<int, string>  $ownedRemoteIds
     */
    private function latestAppReplyAt(Collection $replies, array $ownedRemoteIds): mixed
    {
        return $replies
            ->reject(function (CommentReply $reply) use ($ownedRemoteIds) {
                $platformId = $reply->metadata['platform_id'] ?? null;

                return $platformId !== null && in_array($platformId, $ownedRemoteIds, true);
            })
            ->map(fn (CommentReply $reply) => $reply->published_at ?? $reply->created_at)
            ->max();
    }

    /**
     * @param  array<string, mixed>  $row
     */
    private function applyUpdate(InboxComment $comment, ?Post $post, array $row, string $threadRoot): void
    {
        $this->fillUpdate($comment, $post, $row, $threadRoot);
        $comment->save();
    }

    /**
     * @param  array<string, mixed>  $row
     */
    private function fillUpdate(InboxComment $comment, ?Post $post, array $row, string $threadRoot): void
    {
        $comment->fill([
            'remote_parent_id' => $row['remote_parent_id'] ?? $comment->remote_parent_id,
            'thread_root_remote_id' => $threadRoot,
            'remote_post_id' => $row['remote_post_id'] ?? $comment->remote_post_id,
            'remote_author_id' => $row['remote_author_id'] ?? $comment->remote_author_id,
            'author_username' => $row['author_username'] ?? $comment->author_username,
            'author_name' => $row['author_name'] ?? $comment->author_name,
            // A webhook carries no avatar, so keep the one already stored.
            'author_avatar' => $row['author_avatar'] ?? $comment->author_avatar,
            'content' => $row['content'] ?? $comment->content,
            'permalink' => $row['permalink'] ?? $comment->permalink,
            // Once a comment is ours it stays ours, even if a later delivery
            // lacks the handle.
            'is_owned_by_me' => $comment->is_owned_by_me || (bool) ($row['is_owned_by_me'] ?? false),
            'remote_created_at' => $row['remote_created_at'] ?? $comment->remote_created_at,
            'metadata' => array_merge($comment->metadata ?? [], $row['metadata'] ?? []),
        ]);

        if ($post !== null) {
            $comment->post_id = $post->id;
        }

        // The platform returned this comment, so it is not removed.
        if ($comment->removed_at !== null) {
            $comment->removed_at = null;

            if ($comment->status === InboxCommentStatus::Archived) {
                $comment->status = InboxCommentStatus::Open;
            }
        }
    }

    /**
     * @param  array<string, mixed>  $row
     * @return array<string, mixed>
     */
    private function createAttributes(Account $account, ?Post $post, array $row, string $threadRoot): array
    {
        return [
            'account_id' => $account->id,
            'remote_comment_id' => (string) $row['remote_comment_id'],
            'post_id' => $post?->id,
            'remote_parent_id' => $row['remote_parent_id'] ?? null,
            'thread_root_remote_id' => $threadRoot,
            'remote_post_id' => $row['remote_post_id'] ?? null,
            'remote_author_id' => $row['remote_author_id'] ?? null,
            'author_username' => $row['author_username'] ?? null,
            'author_name' => $row['author_name'] ?? null,
            'author_avatar' => $row['author_avatar'] ?? null,
            'content' => $row['content'] ?? null,
            'permalink' => $row['permalink'] ?? null,
            'is_owned_by_me' => (bool) ($row['is_owned_by_me'] ?? false),
            'remote_created_at' => $row['remote_created_at'] ?? null,
            'metadata' => $row['metadata'] ?? [],
            'status' => InboxCommentStatus::Open,
        ];
    }

    /** @param  Collection<int|string, InboxComment>  $comments */
    private function persistDirtyComments(Collection $comments): void
    {
        $comments
            ->unique('id')
            ->filter(fn (InboxComment $comment): bool => $comment->isDirty())
            ->groupBy(function (InboxComment $comment): string {
                $columns = array_keys($comment->getDirty());
                sort($columns);

                return implode('|', $columns);
            })
            ->each(function (Collection $group): void {
                $updatedAt = now();

                foreach ($group as $comment) {
                    $comment->setUpdatedAt($updatedAt);
                }

                $updateColumns = array_values(array_diff(
                    array_keys($group->first()->getDirty()),
                    ['id', 'account_id', 'remote_comment_id', 'created_at'],
                ));
                $values = $group->map(function (InboxComment $comment): array {
                    $attributes = $comment->getAttributes();

                    return collect(self::PERSISTED_COLUMNS)
                        ->mapWithKeys(fn (string $column): array => [$column => $attributes[$column] ?? null])
                        ->all();
                })->values()->all();

                InboxComment::query()->upsert(
                    $values,
                    ['account_id', 'remote_comment_id'],
                    $updateColumns,
                );

                foreach ($group as $comment) {
                    $comment->syncChanges();
                    $comment->syncOriginal();
                }
            });
    }

    /** @param  array<string, true>  $roots */
    private function rememberRoot(array &$roots, mixed $root): void
    {
        if ($root !== null && $root !== '') {
            $roots[(string) $root] = true;
        }
    }
}
