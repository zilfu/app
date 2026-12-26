<?php

namespace App\Mail\Account;

use App\Models\User;
use Illuminate\Contracts\Queue\ShouldBeEncrypted;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Support\Facades\URL;

/**
 * The code and link that confirm an email address.
 *
 * Encrypted on the queue, because the database only keeps a hash of the code.
 * The link is built when the email is sent, so it doesn't expire while waiting.
 */
class VerifyEmailAddress extends Mailable implements ShouldBeEncrypted, ShouldQueue
{
    public const LINK_MINUTES = 60;

    public function __construct(public User $user, public string $code) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Confirm your email to get started with '.config('app.name'),
        );
    }

    public function content(): Content
    {
        return new Content(
            markdown: 'mail.verify-email-address',
            with: [
                'url' => URL::temporarySignedRoute('verification.verify', now()->addMinutes(self::LINK_MINUTES), [
                    'id' => $this->user->getKey(),
                    'hash' => sha1($this->user->getEmailForVerification()),
                ]),
                'minutes' => self::LINK_MINUTES,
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
