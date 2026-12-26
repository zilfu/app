<?php

namespace App\Jobs;

use App\Enums\ResendEvent;
use App\Jobs\Middleware\IdentifyUser;
use App\Models\User;
use App\Services\ResendEvents;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

/**
 * Reports a milestone to Resend.
 *
 * Queued so the request never waits for Resend, and retried so an outage
 * doesn't lose the event.
 */
class SendResendEvent implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    /** @var int[] */
    public array $backoff = [10, 60, 300];

    public bool $deleteWhenMissingModels = true;

    /**
     * @param  array<string, mixed>  $payload
     */
    public function __construct(
        public User $user,
        public ResendEvent $event,
        public array $payload = [],
    ) {}

    /** @return array<int, object> */
    public function middleware(): array
    {
        return [new IdentifyUser($this->user->id)];
    }

    public function handle(ResendEvents $events): void
    {
        $events->send($this->user, $this->event, $this->payload);
    }
}
