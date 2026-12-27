<?php

namespace App\Enums;

enum ReplyKind: string
{
    /** A new post chained as a reply, on Threads, X and Bluesky. */
    case Thread = 'thread';

    /** A comment on the published post, on Instagram, Facebook and LinkedIn. */
    case Comment = 'comment';
}
