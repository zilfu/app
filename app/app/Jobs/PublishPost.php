<?php

namespace App\Jobs;

use App\Contracts\PublishDriver;
use App\Enums\MediaType;
use App\Enums\PostStatus;
use App\Enums\ScheduledCommentStatus;
use App\Enums\WebhookEvent;
use App\Exceptions\AccountPausedException;
use App\Exceptions\OAuthRefreshException;
use App\Exceptions\PostUnpublishableException;
use App\Exceptions\TikTokRateLimitedException;
use App\Jobs\Middleware\IdentifyUser;
use App\Models\Account;
use App\Models\PendingPostFailure;
use App\Models\Post;
use App\Services\Concerns\DetectsMetaTokenRevocation;
use App\Services\FreeTrial;
use App\Services\Media\MediaLimits;
use App\Services\Media\MediaMeasurer;
use App\Services\Media\PublishMediaPreparer;
use App\Services\OAuth\OAuthManager;
use App\Services\PostQuota;
use App\Services\Publishing\PublishManager;
use App\Services\Publishing\PublishRefusal;
use App\Services\WebhookDispatcher;
use App\Support\Story;
use Illuminate\Contracts\Queue\ShouldBeUnique;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Http\Client\RequestException;
use Illuminate\Queue\MaxAttemptsExceededException;
use Illuminate\Queue\Middleware\WithoutOverlapping;
use Illuminate\Queue\TimeoutExceededException;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class PublishPost implements ShouldBeUnique, ShouldQueue
{
    use DetectsMetaTokenRevocation;
    use Queueable;

    public int $tries = 3;

    public int $maxExceptions = 3;

    /**
     * The platforms can take minutes to process a video.
     */
    public int $timeout = 600;

    /** @var int[] */
    public array $backoff = [30, 120, 300];

    public int $uniqueFor = 3600;

    public function __construct(public Post $post)
    {
        $this->onQueue('publishing');
    }

    public function uniqueId(): string
    {
        return (string) $this->post->id;
    }

    /**
     * Get when the job gives up.
     *
     * Laravel saves this when the job is dispatched. Waiting for a rate limit
     * or a lock then doesn't use up the attempts meant for real failures.
     */
    public function retryUntil(): ?\DateTimeInterface
    {
        return $this->post->account?->social === 'tiktok' ? now()->addMinutes(30) : null;
    }

    /** @return array<int, object> */
    public function middleware(): array
    {
        $middleware = [new IdentifyUser($this->post->user_id)];

        if ($this->post->account?->social === 'tiktok') {
            $middleware[] = $this->tikTokPostLock();
        }

        return $middleware;
    }

    public function handle(PublishManager $manager): void
    {
        if ($this->post->account?->social === 'tiktok') {
            $this->post->refresh();
        }

        $post = $this->post;
        $resumingChildren = $post->account?->social === 'tiktok'
            && $post->status === PostStatus::Published
            && $this->hasPendingChildren($post);

        if (! $resumingChildren && ! in_array($post->status, [PostStatus::Scheduled, PostStatus::Processing])) {
            return;
        }

        $space = $post->account?->space()->first();

        if ($space === null) {
            $post->update([
                'status' => PostStatus::Error,
                'metadata' => array_merge($post->metadata ?? [], [
                    'error' => 'The space was deleted before this post could be published.',
                    'failed_at' => now()->toIso8601String(),
                ]),
            ]);

            return;
        }

        $post->account->setRelation('space', $space);

        if ($this->failOnParkedAccount($post)) {
            return;
        }

        if (! $resumingChildren && $this->failOnUnpublishableMedia($post)) {
            return;
        }

        if (! $resumingChildren) {
            $post->update(['status' => PostStatus::Processing]);
        }

        $this->ensureFreshToken($post->account);

        $driver = $manager->driver($post->account->social);

        /**
         * A refusal is final, so fail instead of throwing. This also records
         * the error on a thread's reply, which a retry would skip.
         */
        try {
            $this->publishWithChildren($post, $driver);
        } catch (TikTokRateLimitedException $e) {
            $deadline = $this->job?->retryUntil();
            $this->release($deadline === null
                ? $e->retryAfter
                : min($e->retryAfter, max(1, $deadline - now()->getTimestamp() + 1)));
        } catch (PostUnpublishableException $e) {
            $this->fail($e);
        } catch (RequestException $e) {
            $refusal = app(PublishRefusal::class)->from($e, $post->account);

            if ($refusal === null) {
                throw $e;
            }

            $this->fail($refusal);

            // Done after fail(), because this sends an email and an error there
            // must not undo the refusal.
            if ($this->isTokenRevoked($e) && $post->account->disconnected_at === null) {
                $post->account->update(['disconnected_at' => now()]);
            }
        }
    }

    private function publishWithChildren(Post $post, PublishDriver $driver): void
    {
        $previousId = $post->metadata['platform_id'] ?? null;

        if ($post->status !== PostStatus::Published) {
            $space = $post->account->space;

            $result = $driver->publish($post->account, [
                'content' => $post->content,
                'media' => $this->mediaFor($post),
                'topic_tag' => $post->metadata['topic_tag'] ?? null,
                'metadata' => $post->metadata ?? [],
                'checkpoint' => fn (array $metadata) => $this->checkpoint($post, $metadata),
            ]);

            DB::transaction(function () use ($post, $space, $result) {
                app(PostQuota::class)->recordPublished($post, $space);

                $post->update([
                    'status' => PostStatus::Published,
                    'published_at' => now(),
                    'metadata' => $this->publishedMetadata($post, $result),
                ]);
            });

            app(WebhookDispatcher::class)->dispatch(WebhookEvent::PostPublished, $post->account->space, [
                'post_id' => $post->id,
                'cluster_id' => $post->cluster_id,
                'account_id' => $post->account_id,
                'platform_id' => $result['id'],
                'permalink' => $result['permalink'],
                'published_at' => $post->published_at->toIso8601String(),
            ]);

            $this->armScheduledComments($post);

            $previousId = $result['id'];
        }

        foreach ($post->children as $child) {
            if ($child->status === PostStatus::Published) {
                $previousId = $child->metadata['platform_id'] ?? $previousId;

                continue;
            }

            if ($this->failOnUnpublishableMedia($child)) {
                return;
            }

            $child->update(['status' => PostStatus::Processing]);

            $childResult = $driver->publish($child->account, [
                'content' => $child->content,
                'media' => $this->mediaFor($child),
                'metadata' => $child->metadata ?? [],
                'checkpoint' => fn (array $metadata) => $this->checkpoint($child, $metadata),
            ], $previousId);

            $child->update([
                'status' => PostStatus::Published,
                'published_at' => now(),
                'metadata' => $this->publishedMetadata($child, $childResult),
            ]);

            $previousId = $childResult['id'] ?? $previousId;
        }
    }

    /** @param  array<string, mixed>  $metadata */
    private function checkpoint(Post $post, array $metadata): void
    {
        $post->update([
            'metadata' => array_merge($post->metadata ?? [], $metadata),
        ]);
    }

    /**
     * Get the post's media, resized for its network when needed.
     *
     * @return \Illuminate\Support\Collection<int, \App\Models\Media>
     */
    private function mediaFor(Post $post): Collection
    {
        return app(PublishMediaPreparer::class)->prepare($post->media, $post->account->social);
    }

    /**
     * Fail a post whose account is switched off, and say why.
     *
     * Either the plan no longer covers the account, or its owner paused it.
     * Reconnecting fixes neither, so the message never suggests it.
     */
    private function failOnParkedAccount(Post $post): bool
    {
        $account = $post->account;

        if ($account === null || $account->is_active) {
            return false;
        }

        $handle = "@{$account->handler}";

        /**
         * An expired trial parks every account, and only a plan can fix that.
         */
        $owner = $account->space?->user;
        $trialEnded = $account->quota_parked_at !== null
            && $owner !== null
            && app(FreeTrial::class)->endedWithoutConverting($owner);

        $this->fail(new AccountPausedException(match (true) {
            $trialEnded => "{$handle} is paused because your free trial has ended, so this post could not go out. Nothing is wrong with the connection — choose a plan to switch your accounts back on, then schedule the post again.",
            $account->quota_parked_at !== null => "{$handle} is paused because your plan covers fewer accounts than you have connected, so this post could not go out. Nothing is wrong with the connection — upgrade your plan, or pause another account to make room for this one, then schedule the post again.",
            default => "{$handle} is paused, so this post could not go out. Switch the account back on in Accounts, then schedule the post again.",
        }));

        return true;
    }

    /**
     * Fail a post whose media the network won't take, and say why.
     *
     * Saving already refuses these, but a limit can change after scheduling.
     * Older images are measured first, because failing is final.
     *
     * The shape is only checked here, where the post has a single network.
     */
    private function failOnUnpublishableMedia(Post $post): bool
    {
        $limits = app(MediaLimits::class);
        $measurer = app(MediaMeasurer::class);
        $inCarousel = $post->media->count() > 1;
        $limitsKey = Story::limitsKey($post->account?->social, $post->metadata);

        foreach ($post->media as $media) {
            if ($media->type === MediaType::Image && ($media->width ?? 0) <= 0) {
                $measurer->measure($media);
            }

            $violation = $limits->violation($media, $limitsKey, $inCarousel)
                ?? $limits->shapeViolation($media, $limitsKey);

            if ($violation !== null) {
                $this->fail(new RuntimeException($violation));

                return true;
            }
        }

        return false;
    }

    /**
     * Merge the driver's result into the post's metadata.
     *
     * `platform_id` is only written when the platform named one, because
     * everything that reads it expects an id that works.
     *
     * @param  array{id: ?string, permalink: ?string, metadata?: array<string, mixed>}  $result
     * @return array<string, mixed>
     */
    private function publishedMetadata(Post $post, array $result): array
    {
        $metadata = array_merge($post->metadata ?? [], $result['metadata'] ?? [], [
            'permalink' => $result['permalink'],
        ]);

        if ($result['id'] !== null) {
            $metadata['platform_id'] = $result['id'];
        }

        return $metadata;
    }

    /**
     * Schedule the waiting comments, now that the post is live.
     */
    private function armScheduledComments(Post $post): void
    {
        if ($post->isStory()) {
            $post->scheduledComments()
                ->where('status', ScheduledCommentStatus::Pending)
                ->update(['status' => ScheduledCommentStatus::Skipped]);

            return;
        }

        foreach ($post->scheduledComments()->where('status', ScheduledCommentStatus::Pending)->get() as $comment) {
            $comment->setRelation('post', $post);
            $comment->arm();
        }
    }

    private function ensureFreshToken(Account $account): void
    {
        try {
            app(OAuthManager::class)->ensureFreshToken($account);
        } catch (OAuthRefreshException $e) {
            $this->fail($e);

            throw $e;
        }
    }

    public function failed(\Throwable $exception): void
    {
        /**
         * A timeout runs in the worker that still holds the lock.
         */
        if ($exception instanceof TimeoutExceededException
            || ! ($exception instanceof MaxAttemptsExceededException)
            || $this->post->account?->social !== 'tiktok') {
            $this->recordFailure($exception);

            return;
        }

        /**
         * An expired job fails before its middleware runs, so check the lock
         * here too.
         */
        $lock = Cache::lock($this->tikTokPostLock()->getLockKey($this), $this->timeout + 30);

        if (! $lock->get()) {
            return;
        }

        try {
            $this->recordFailure($exception);
        } finally {
            $lock->release();
        }
    }

    private function recordFailure(\Throwable $exception): void
    {
        if ($this->post->account?->social === 'tiktok') {
            $this->post->refresh();

            if ($this->post->status === PostStatus::Published && ! $this->hasPendingChildren($this->post)) {
                return;
            }
        }

        if ($exception instanceof MaxAttemptsExceededException && $this->post->account?->social === 'tiktok') {
            $exception = new RuntimeException(
                $exception instanceof TimeoutExceededException
                    ? 'TikTok publishing timed out before completion could be confirmed. Please retry the post later.'
                    : 'TikTok publishing could not finish within the 30-minute retry window. Please retry the post later.',
                previous: $exception,
            );
        }

        $posts = collect([$this->post, ...$this->post->children]);

        $posts->each(function (Post $post) use ($exception) {
            if ($post->status === PostStatus::Published) {
                return;
            }

            $post->update([
                'status' => PostStatus::Error,
                'metadata' => array_merge($post->metadata ?? [], [
                    'error' => $exception->getMessage(),
                    'failed_at' => now()->toIso8601String(),
                ]),
            ]);
        });

        if ($this->post->status !== PostStatus::Published) {
            $this->post->scheduledComments()
                ->where('status', ScheduledCommentStatus::Pending)
                ->update(['status' => ScheduledCommentStatus::Skipped]);
        }

        app(WebhookDispatcher::class)->dispatch(WebhookEvent::PostFailed, $this->post->account->space, [
            'post_id' => $this->post->id,
            'cluster_id' => $this->post->cluster_id,
            'account_id' => $this->post->account_id,
            'error' => $exception->getMessage(),
        ]);

        /**
         * A lapsed plan can fail many posts at once, and the user already
         * received an email about it.
         */
        if ($exception instanceof AccountPausedException) {
            return;
        }

        $posts->each(function (Post $post) {
            if ($post->status === PostStatus::Error) {
                PendingPostFailure::record($post);
            }
        });
    }

    private function hasPendingChildren(Post $post): bool
    {
        return $post->children->contains(fn (Post $child) => in_array($child->status, [PostStatus::Scheduled, PostStatus::Processing]));
    }

    private function tikTokPostLock(): WithoutOverlapping
    {
        return (new WithoutOverlapping('tiktok-post:'.$this->post->id))
            ->releaseAfter(5)
            ->expireAfter($this->timeout + 30);
    }
}
