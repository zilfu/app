<?php

namespace App\Jobs;

use App\Enums\ResendEvent;
use App\Jobs\Middleware\IdentifyUser;
use App\Models\User;
use App\Services\ResendEvents;
use App\Services\ResendSegment;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

/**
 * Adds a new user to the Resend mailing list, then reports the sign-up.
 *
 * Queued so the sign-up never waits for Resend, and retried so an outage
 * doesn't lose the contact.
 */
class SubscribeToMailingList implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    /** @var int[] */
    public array $backoff = [10, 60, 300];

    /**
     * `invited` marks a teammate, who shouldn't get the emails about connecting
     * a first account. The invitation is gone by the time this job runs.
     */
    public function __construct(public User $user, public bool $invited = false) {}

    /** @return array<int, object> */
    public function middleware(): array
    {
        return [new IdentifyUser($this->user->id)];
    }

    /**
     * The event is sent here because the contact must exist first.
     */
    public function handle(ResendSegment $segment, ResendEvents $events): void
    {
        $segment->subscribe($this->user);

        // A string, because Resend only compares strings.
        $events->send($this->user, ResendEvent::UserCreated, [
            'joined_via' => $this->invited ? 'invitation' : 'direct',
        ]);
    }
}
