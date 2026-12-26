<?php

namespace App\Jobs;

use App\Services\ResendSegment;
use Illuminate\Contracts\Queue\ShouldBeEncrypted;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

/**
 * Deletes a deleted user's Resend contact, so they get no more emails.
 *
 * The row is gone, so the job carries the email and is encrypted.
 */
class RemoveFromMailingList implements ShouldBeEncrypted, ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    /** @var int[] */
    public array $backoff = [10, 60, 300];

    public function __construct(public string $email) {}

    public function handle(ResendSegment $segment): void
    {
        $segment->remove($this->email);
    }
}
