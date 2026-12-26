<?php

namespace App\Contracts;

use App\Enums\ReplyKind;
use App\Models\Account;
use App\Support\ReplyTarget;
use Illuminate\Database\Eloquent\Collection;

interface PublishDriver
{
    /**
     * Publish the post and return its id on the platform.
     *
     * `id` is null when the platform hasn't named the post yet, as TikTok does
     * during moderation. Anything a later repair may need goes in `metadata`.
     *
     * @param  array{content: string, media: Collection<int, \App\Models\Media>, topic_tag: ?string, metadata?: array<string, mixed>, checkpoint?: \Closure(array<string, mixed>): void}  $payload
     * @return array{id: ?string, permalink: ?string, metadata?: array<string, mixed>}
     */
    public function publish(Account $account, array $payload, ?string $replyToId = null): array;

    /**
     * Get how the platform replies to one of your own posts, or null when it
     * can't.
     */
    public function replyKind(): ?ReplyKind;

    /**
     * @param  array{content: string, media: Collection<int, \App\Models\Media>, topic_tag: ?string}  $payload
     * @return array{id: string, permalink: ?string}
     */
    public function publishReply(Account $account, array $payload, ReplyTarget $target): array;
}
