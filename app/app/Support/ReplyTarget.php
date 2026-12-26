<?php

namespace App\Support;

use App\Enums\ReplyKind;
use App\Enums\ReplyTargetType;

/**
 * The post or comment a reply attaches to, and how.
 *
 * `$targetType` says what `$remoteId` names, because Instagram uses another
 * endpoint for each.
 */
class ReplyTarget
{
    public function __construct(
        public string $remoteId,
        public ReplyKind $kind,
        public ?string $rootRemoteId = null,
        public ReplyTargetType $targetType = ReplyTargetType::Media,
    ) {}
}
