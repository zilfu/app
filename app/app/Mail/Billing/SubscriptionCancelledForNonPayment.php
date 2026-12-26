<?php

namespace App\Mail\Billing;

use App\Enums\Plan;
use App\Models\User;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

/**
 * Tells the owner their subscription ended because it wasn't paid, whether
 * Stripe or a person cancelled it.
 */
class SubscriptionCancelledForNonPayment extends Mailable implements ShouldQueue
{
    /**
     * @param  ?Plan  $plan  the plan that lapsed, or null when its price is no longer one we sell
     */
    public function __construct(public User $user, public ?Plan $plan) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Your '.config('app.name').' subscription has been cancelled',
        );
    }

    public function content(): Content
    {
        return new Content(
            markdown: 'mail.subscription-cancelled-for-non-payment',
            with: [
                'plan' => $this->plan,
                'url' => route('paywall'),
            ],
        );
    }

    /**
     * @return array<int, \Illuminate\Mail\Mailables\Attachment>
     */
    public function attachments(): array
    {
        return [];
    }
}
