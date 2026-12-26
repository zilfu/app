<?php

namespace App\Enums;

/**
 * A feature that depends on OAuth scopes the account may lack.
 *
 * The frontend only knows these names. Their scopes are in
 * config('oauth.capability_scopes').
 */
enum AccountCapability: string
{
    case FirstComment = 'first_comment';
    case Inbox = 'inbox';
    case PostImport = 'post_import';

    /**
     * Get the wording for the reconnect prompt.
     */
    public function label(): string
    {
        return match ($this) {
            self::FirstComment => 'Follow-up comments',
            self::Inbox => 'Inbox',
            self::PostImport => 'Post import',
        };
    }

    /**
     * Determine if the reconnect prompt should mention this capability.
     *
     * Post import runs in the background, so nobody would recognize it.
     */
    public function isNameable(): bool
    {
        return match ($this) {
            self::FirstComment, self::Inbox => true,
            self::PostImport => false,
        };
    }
}
