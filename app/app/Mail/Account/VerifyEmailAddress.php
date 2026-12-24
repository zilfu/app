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
 * The code and the link that confirm an email address, the step before the
 * free trial. Encrypted on the queue, because only a hash of the code is kept
 * and the job would hold it in full.
 *
 * The URL is signed the way Laravel's own VerifyEmail notification signs it,
 * so EmailVerificationRequest can check it unchanged. It is built when the
 * mail is rendered, on the queue, so its hour runs from sending.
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
