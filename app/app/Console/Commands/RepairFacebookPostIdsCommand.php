<?php

namespace App\Console\Commands;

use App\Enums\ScheduledCommentStatus;
use App\Models\Account;
use App\Models\Post;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;

/**
 * Repairs the stored id of Facebook posts that Graph can't address: a video's
 * id, or a post id without its page prefix.
 *
 * Without this, those posts get no analytics, comments or first comment. Adding
 * the prefix is tried first, because it saves a lookup.
 */
class RepairFacebookPostIdsCommand extends Command
{
    protected $signature = 'posts:repair-facebook-ids
        {--account= : Limit to one account ID}
        {--dry-run : Report what would change without writing}';

    protected $description = 'Resolve the addressable post id for Facebook posts stored under an unqualified one';

    public function handle(): int
    {
        $posts = $this->candidates();

        if ($posts->isEmpty()) {
            $this->info('No Facebook posts are stored under an unqualified id.');

            return self::SUCCESS;
        }

        $this->info("Found {$posts->count()} post(s) to inspect.");

        $repaired = 0;
        $unavailable = 0;

        foreach ($posts as $post) {
            $token = $this->tokenFor($post->account);

            if (! $token) {
                $this->warn("Post #{$post->id}: account {$post->account_id} has no usable token, skipped.");

                continue;
            }

            $storedId = $post->metadata['platform_id'];
            $pageId = (string) $post->account->sid;

            if ($qualified = $this->qualifiedPostId($token, $pageId, $storedId)) {
                $this->line("Post #{$post->id}: {$storedId} -> {$qualified} (page prefix restored)");

                $this->rewrite($post, $qualified);

                $repaired++;

                continue;
            }

            try {
                $node = Http::get("https://graph.facebook.com/v22.0/{$storedId}", [
                    'fields' => 'post_id',
                    'access_token' => $token,
                ])->throw()->json();
            } catch (\Throwable $e) {
                $this->warn("Post #{$post->id} ({$storedId}): {$e->getMessage()}");

                continue;
            }

            $postId = $node['post_id'] ?? null;

            if (! is_string($postId)) {
                $this->warn("Post #{$post->id} ({$storedId}): Meta reports no post_id, marked unavailable.");

                if (! $this->option('dry-run')) {
                    $post->forceFill(['platform_unavailable_at' => now()])->save();
                }

                $unavailable++;

                continue;
            }

            $postId = str_contains($postId, '_') ? $postId : "{$pageId}_{$postId}";

            $this->line("Post #{$post->id}: {$storedId} -> {$postId}");

            $this->rewrite($post, $postId);

            $repaired++;
        }

        $this->info($this->option('dry-run')
            ? "Dry run: {$repaired} would be repaired, {$unavailable} marked unavailable."
            : "Repaired {$repaired} post(s), marked {$unavailable} unavailable.");

        return self::SUCCESS;
    }

    /**
     * Save the repaired id on the post, and on its follow-up comment if that
     * hasn't been published.
     */
    private function rewrite(Post $post, string $postId): void
    {
        if ($this->option('dry-run')) {
            return;
        }

        $post->update([
            'metadata' => array_merge($post->metadata ?? [], ['platform_id' => $postId]),
        ]);

        $post->scheduledComments()
            ->whereIn('status', [ScheduledCommentStatus::Pending, ScheduledCommentStatus::Scheduled])
            ->update(['reply_to_platform_id' => $postId]);
    }

    /**
     * Get the stored id with its page prefix, or null when Graph can't read it
     * either.
     */
    private function qualifiedPostId(string $token, string $pageId, string $storedId): ?string
    {
        $candidate = "{$pageId}_{$storedId}";

        try {
            $node = Http::get("https://graph.facebook.com/v22.0/{$candidate}", [
                'fields' => 'id',
                'access_token' => $token,
            ])->throw()->json();
        } catch (\Throwable) {
            return null;
        }

        return isset($node['id']) ? $candidate : null;
    }

    /**
     * @return \Illuminate\Database\Eloquent\Collection<int, Post>
     */
    private function candidates()
    {
        return Post::query()
            ->with('account')
            ->whereNotNull('metadata->platform_id')
            ->withoutStories()
            ->whereNull('platform_unavailable_at')
            ->whereRelation('account', 'social', 'facebook')
            ->when($this->option('account'), fn ($query, $account) => $query->where('account_id', $account))
            ->get()
            ->filter(fn (Post $post): bool => ! str_contains((string) $post->metadata['platform_id'], '_'));
    }

    private function tokenFor(?Account $account): ?string
    {
        if (! $account || $account->disconnected_at) {
            return null;
        }

        $token = json_decode((string) $account->session, true)['access_token'] ?? null;

        return is_string($token) ? $token : null;
    }
}
