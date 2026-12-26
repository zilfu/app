<?php

namespace App\Enums;

enum CommentIngestion: string
{
    /** The platform sends new comments to a webhook, with polling as a backstop. */
    case Webhook = 'webhook';
}
