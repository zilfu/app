<?php

namespace App\Mail\Workspace;

use App\Models\Account;
use App\Models\Space;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

/**
 * Tells the member who created a connect link that a client used it.
 */
class ConnectLinkUsedMail extends Mailable implements ShouldQueue
{
    private string $spaceName;

    /**
     * Private, because a public property would replace the escaped data below.
     *
     * Holds names only, so no token reaches the queue.
     *
     * @var list<array{name: string, social: string}>
     */
    private array $connected;

    /**
     * @param  list<Account>  $accounts
     */
    public function __construct(Space $space, array $accounts)
    {
        $this->spaceName = $space->name;
        $this->connected = array_map(fn (Account $account): array => [
            'name' => $account->display_name,
            'social' => $account->social,
        ], $accounts);
    }

    public function envelope(): Envelope
    {
        $count = count($this->connected);
        $what = $count === 1 ? $this->connected[0]['name'] : "{$count} accounts";

        return new Envelope(
            subject: "Your client connected {$what} to {$this->spaceName}",
        );
    }

    /**
     * These names come from the client's profile, and Blade's escaping doesn't
     * stop Markdown links.
     */
    private static function escapeMarkdown(string $value): string
    {
        return (string) preg_replace('/([\\`*_{}\[\]()#+\-.!|<>~])/', '\\\\$1', $value);
    }

    public function content(): Content
    {
        /** @var array<string, string> $platforms */
        $platforms = config('oauth.platform_names', []);

        return new Content(
            markdown: 'mail.connect-link-used',
            with: [
                'spaceName' => self::escapeMarkdown($this->spaceName),
                'connected' => array_map(fn (array $account): array => [
                    'name' => self::escapeMarkdown($account['name']),
                    'platform' => $platforms[$account['social']] ?? ucfirst($account['social']),
                ], $this->connected),
                'url' => route('settings.accounts'),
            ],
        );
    }
}
