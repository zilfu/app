<?php

namespace App\Mail\Account;

use App\Models\User;
use Illuminate\Contracts\Queue\ShouldBeEncrypted;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

/**
 * The link that sets a new password. Encrypted on the queue, because the
 * database keeps only a hash of the token and the job would hold it in full.
 */
class ResetPassword extends Mailable implements ShouldBeEncrypted, ShouldQueue
{
    public function __construct(public User $user, public string $token) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Reset your '.config('app.name').' password',
        );
    }

    public function content(): Content
    {
        return new Content(
            markdown: 'mail.reset-password',
            with: [
                'url' => route('password.reset', ['token' => $this->token, 'email' => $this->user->email]),
                'minutes' => config('auth.passwords.users.expire'),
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
