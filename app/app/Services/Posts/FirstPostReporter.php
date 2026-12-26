<?php

namespace App\Services\Posts;

use App\Enums\ResendEvent;
use App\Jobs\SendResendEvent;
use App\Models\Post;

/**
 * Tells Resend about an author's first post, drafts included.
 *
 * Bound as scoped, because it remembers the authors it has checked for one
 * request or job.
 */
class FirstPostReporter
{
    /** @var array<int, true> */
    private array $checked = [];

    public function report(Post $post): void
    {
        $authorId = $post->user_id;

        // A checked author already has a post, so this one can't be their
        // first.
        if ($authorId === null || isset($this->checked[$authorId])) {
            return;
        }

        $this->checked[$authorId] = true;

        $hasEarlierPost = Post::query()
            ->where('user_id', $authorId)
            ->whereKeyNot($post->getKey())
            ->exists();

        if ($hasEarlierPost) {
            return;
        }

        // Use a query instead of the `user` relation, so the new model isn't
        // left with a stale copy.
        $author = $post->user()->first();

        if ($author === null) {
            return;
        }

        SendResendEvent::dispatch($author, ResendEvent::PostCreated);
    }
}
