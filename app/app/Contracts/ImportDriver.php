<?php

namespace App\Contracts;

use App\Enums\PostKind;
use App\Models\Account;

/**
 * @phpstan-type ImportedMedia array{source_id: string, type: \App\Enums\MediaType, source_url: string, mime: string|null}
 * @phpstan-type ImportedPost array{platform_id: string, permalink: string|null, text: string, published_at: \Illuminate\Support\Carbon, kind: PostKind, media: array<int, ImportedMedia>}
 */
interface ImportDriver
{
    /**
     * Get one post by its platform id, or null when its kind isn't imported.
     *
     * @return ImportedPost|null
     */
    public function fetch(Account $account, string $platformId): ?array;

    /**
     * Get the account's own posts of the last $days, without the kinds that
     * aren't imported.
     *
     * @return array<int, ImportedPost>
     */
    public function recent(Account $account, int $days): array;

    /**
     * Get the kinds of posts that aren't imported.
     *
     * @return array<int, PostKind>
     */
    public function skips(): array;
}
