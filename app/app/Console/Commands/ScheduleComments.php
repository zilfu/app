<?php

namespace App\Console\Commands;

use App\Enums\PostStatus;
use App\Enums\ScheduledCommentStatus;
use App\Jobs\PublishComment;
use App\Models\ScheduledComment;
use Illuminate\Console\Command;

class ScheduleComments extends Command
{
    protected $signature = 'comments:schedule';

    protected $description = 'Dispatch publishing jobs for due scheduled follow-up comments';

    public function handle(): int
    {
        $this->reconcilePendingComments();

        $comments = ScheduledComment::query()
            ->where('status', ScheduledCommentStatus::Scheduled)
            ->whereNotNull('reply_to_platform_id')
            ->where('scheduled_at', '<=', now())
            ->get();

        foreach ($comments as $comment) {
            PublishComment::dispatch($comment);
        }

        $this->info("Dispatched {$comments->count()} comment(s).");

        return self::SUCCESS;
    }

    /**
     * Schedule the comments whose post is live but whose own scheduling failed.
     */
    private function reconcilePendingComments(): void
    {
        $pending = ScheduledComment::query()
            ->where('status', ScheduledCommentStatus::Pending)
            ->whereHas('post', fn ($query) => $query->where('status', PostStatus::Published))
            ->with('post')
            ->get();

        foreach ($pending as $comment) {
            if (($comment->post->metadata['platform_id'] ?? null) !== null && $comment->post->published_at !== null) {
                $comment->arm();
            }
        }
    }
}
