<?php

namespace App\Enums;

enum InboxCommentKind: string
{
    /** A public comment under one of the account's posts. */
    case Comment = 'comment';

    /** A private direct message sent to the account. */
    case Message = 'message';
}
