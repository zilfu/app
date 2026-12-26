<?php

namespace App\Services;

use App\Enums\ResendEvent;
use App\Models\User;
use Resend\Laravel\Facades\Resend;

/**
 * Sends events to Resend, which decides which emails follow.
 *
 * Does nothing without a configured segment, because then no contact exists.
 */
class ResendEvents
{
    /**
     * An empty payload is left out, because PHP encodes it as an array and
     * Resend expects an object.
     *
     * @param  array<string, mixed>  $payload
     */
    public function send(User $user, ResendEvent $event, array $payload = []): void
    {
        if (empty(config('services.resend.segment_id'))) {
            return;
        }

        Resend::events()->send(array_filter([
            'event' => $event->value,
            'email' => $user->email,
            'payload' => $payload === [] ? null : $payload,
        ]));
    }
}
