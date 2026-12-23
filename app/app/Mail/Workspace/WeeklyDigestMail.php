<?php

namespace App\Mail\Workspace;

use App\Services\WeeklyDigestBuilder;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Mail\Mailables\Headers;
use Illuminate\Support\Number;

/**
 * The Saturday summary of an organization's week, sent to its owner.
 *
 * @see WeeklyDigestBuilder for what goes in it and when there is none to send.
 */
class WeeklyDigestMail extends Mailable
{
    /**
     * Private: a public property would replace the escaped view data below.
     *
     * @param  array{organization: string, published: int, published_change_pct: float|null, failed: int, spaces: list<array{name: string, accounts: list<array<string, mixed>>}>}  $digest
     */
    public function __construct(private array $digest, private string $unsubscribeUrl) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Weekly digest for '.$this->digest['organization'],
        );
    }

    /**
     * Lets Gmail and Apple Mail show their own unsubscribe button, which
     * posts to the same signed link the footer carries.
     */
    public function headers(): Headers
    {
        return new Headers(text: [
            'List-Unsubscribe' => '<'.$this->unsubscribeUrl.'>',
            'List-Unsubscribe-Post' => 'List-Unsubscribe=One-Click',
        ]);
    }

    public function content(): Content
    {
        return new Content(
            markdown: 'mail.weekly-digest',
            with: [
                'organization' => self::escapeMarkdown($this->digest['organization']),
                'published' => self::count($this->digest['published'], 'post'),
                'publishedChange' => self::percent($this->digest['published_change_pct']),
                'failed' => $this->digest['failed'],
                'quiet' => $this->digest['published'] === 0 && $this->digest['failed'] === 0,
                'showSpaces' => count($this->digest['spaces']) > 1,
                'spaces' => array_map(fn (array $space): array => [
                    'name' => self::escapeMarkdown($space['name']),
                    'accounts' => array_map(fn (array $account): array => [
                        'heading' => $account['platform'].' · '.self::escapeMarkdown($account['name']),
                        'published' => self::count($account['published'], 'post').' published',
                        'interactions' => $account['interactions'] === null
                            ? null
                            : self::count($account['interactions'], 'interaction').self::percent($account['interactions_change_pct']),
                        'followers' => $account['followers'] === null
                            ? null
                            : self::count($account['followers'], 'follower').self::difference($account['followers_change']),
                    ], $space['accounts']),
                ], $this->digest['spaces']),
                'url' => route('posts'),
                'unsubscribeUrl' => $this->unsubscribeUrl,
            ],
        );
    }

    /**
     * Organization, space and account names are typed by people or come from
     * a platform profile, so they are escaped as Markdown: Blade's escaping
     * stops HTML, not a name like `[Sign in](https://…)` turning into a link.
     */
    private static function escapeMarkdown(string $value): string
    {
        return (string) preg_replace('/([\\\\`*_{}\[\]()#+\-.!|<>~])/', '\\\\$1', $value);
    }

    private static function count(int $value, string $noun): string
    {
        return Number::format($value).' '.($value === 1 ? $noun : $noun.'s');
    }

    /** Empty when there is no earlier week to compare with. */
    private static function percent(?float $change): string
    {
        return match (true) {
            $change === null => '',
            round($change) == 0 => ', no change',
            $change > 0 => ', up '.Number::format(round($change)).'%',
            default => ', down '.Number::format(round(abs($change))).'%',
        };
    }

    private static function difference(?int $change): string
    {
        return match (true) {
            $change === null => '',
            $change === 0 => ', no change',
            $change > 0 => ', +'.Number::format($change).' this week',
            default => ', -'.Number::format(abs($change)).' this week',
        };
    }
}
