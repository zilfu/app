<?php

namespace App\Jobs;

use App\Services\MetaConversionsApi;
use Illuminate\Contracts\Queue\ShouldBeEncrypted;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

/**
 * Queued so Stripe's webhook never waits for Meta, and encrypted because it
 * carries the email.
 */
class ReportSubscriptionToMeta implements ShouldBeEncrypted, ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    /** @var int[] */
    public array $backoff = [10, 60, 300];

    /**
     * @param  array<string, mixed>  $payment
     */
    public function __construct(public array $payment) {}

    public function handle(MetaConversionsApi $meta): void
    {
        $meta->subscribe($this->payment);
    }
}
