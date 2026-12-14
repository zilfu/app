<?php

namespace App\Services\Posts;

use App\Enums\ResendEvent;
use App\Jobs\SendResendEvent;
use App\Models\Post;

/**
 * Tells Resend an author has a post, but only for their first one ever. Any
 * post counts, draft included, matching the activation gate this replaces —
 * so an analytics import that writes rows through Eloquent also closes it.
 *
 * Bound as `scoped`: it remembers which authors it has already looked at, so a
 * submission that fans out to many accounts and thread replies asks the
 * database once instead of once per row. The memo must not outlive the request
 * or job, or a queue worker would hold every author it ever saw.
 */
class FirstPostReporter
{
    /** @var array<int, true> */
    private array $checked = [];

    public function report(Post $post): void
    {
        $authorId = $post->user_id;

        // Once an author has been looked at here they have at least this post,
        // so nothing created later in the same request can be their first.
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

        // The author is fetched through the relation query rather than the
        // `user` accessor so the freshly created model is handed back with no
        // relations warmed: a caller that updates the author afterwards would
        // otherwise read this hook's stale copy.
        $author = $post->user()->first();

        if ($author === null) {
            return;
        }

        SendResendEvent::dispatch($author, ResendEvent::PostCreated);
    }
}
