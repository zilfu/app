<?php

namespace App\Enums;

enum PostCreatedWith: string
{
    case Web = 'web';
    case Api = 'api';
    case Cli = 'cli';
    case Mcp = 'mcp';
    case Assistant = 'assistant';
    case Import = 'import';

    /** Stands in for posts from before the source was recorded. */
    public const string UNKNOWN = 'unknown';

    /**
     * Get the sources a post written in Zilfu can have, for the backoffice.
     *
     * @return list<string>
     */
    public static function writtenSources(): array
    {
        return [
            ...array_column(array_filter(self::cases(), fn (self $source): bool => $source !== self::Import), 'value'),
            self::UNKNOWN,
        ];
    }
}
