<?php

namespace App\Services\Posts;

use App\Enums\PostStatus;
use App\Enums\ScheduledCommentStatus;
use App\Jobs\PublishPost;
use App\Models\Post;
use Illuminate\Support\Facades\DB;

class PostRetrier
{
    /**
     * Send a failed post out again, with its unpublished replies.
     *
     * The caller has checked that the post failed and that this person may
     * publish it.
     *
     * @throws \Symfony\Component\HttpKernel\Exception\HttpException
     */
    public function retry(Post $post): Post
    {
        if ($post->account->disconnected_at !== null) {
            abort(422, 'Account is disconnected. Reconnect before retrying.');
        }

        $clearError = fn (Post $p) => array_diff_key($p->metadata ?? [], array_flip(['error', 'failed_at']));

        DB::transaction(function () use ($post, $clearError) {
            $post->update([
                'status' => PostStatus::Scheduled,
                'metadata' => $clearError($post) ?: null,
            ]);

            foreach ($post->children as $child) {
                if ($child->status === PostStatus::Published) {
                    continue;
                }

                $child->update([
                    'status' => PostStatus::Scheduled,
                    'metadata' => $clearError($child) ?: null,
                ]);
            }

            $post->scheduledComments()
                ->where('status', ScheduledCommentStatus::Skipped)
                ->update(['status' => ScheduledCommentStatus::Pending]);
        });

        PublishPost::dispatch($post->fresh()->load('children'));

        return $post;
    }
}
