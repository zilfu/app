<?php

namespace App\Jobs;

use App\Enums\InboxCommentKind;
use App\Models\Account;
use App\Models\CommentReply;
use App\Models\InboxComment;
use App\Services\Comments\InboxCommentWriter;
use App\Services\Messages\MessageManager;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;

/**
 * Stores one inbound direct message (or the echo of one we sent) in the
 * inbox, as a turn in the conversation with that person.
 */
class ProcessInboundMessage implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    /** @var int[] */
    public array $backoff = [30, 120, 300];

    /**
     * @param  array<string, mixed>  $row  Normalized message row from the webhook.
     */
    public function __construct(public array $row) {}

    public function handle(InboxCommentWriter $writer, MessageManager $messages): void
    {
        $row = $this->row;

        // The same Instagram account or Page can be connected in more than one
        // space. Each of them gets the conversation, as each would see it on
        // the platform.
        $accounts = Account::query()
            ->where('social', $row['social'])
            ->where('sid', $row['owner_id'])
            ->whereNull('disconnected_at')
            ->get();

        if ($accounts->isEmpty()) {
            // A connect may still be writing its account. Retry a few times,
            // then let it go: messages for an account nobody connected are
            // expected while its subscription lingers.
            if ($this->attempts() < $this->tries) {
                $this->release($this->backoff[$this->attempts() - 1]);
            } else {
                Log::info('Ignoring inbound message for an unconnected recipient', [
                    'social' => $row['social'],
                    'recipient_id' => $row['owner_id'],
                ]);
            }

            return;
        }

        foreach ($accounts as $account) {
            if ($row['is_deleted']) {
                // The deletion can overtake the message it deletes. Wait for
                // the message to land rather than lose the deletion.
                if (! $this->markRemoved($account, $row) && $this->attempts() < $this->tries) {
                    $this->release($this->backoff[$this->attempts() - 1]);

                    return;
                }

                continue;
            }

            $threadRoot = self::threadRoot($account, $row['participant_id']);

            $writer->store($account, null, [
                'kind' => InboxCommentKind::Message->value,
                'remote_comment_id' => $row['remote_message_id'],
                'remote_parent_id' => null,
                'thread_root_remote_id' => $threadRoot,
                'remote_post_id' => null,
                'remote_author_id' => $row['is_owned_by_me'] ? $account->sid : $row['participant_id'],
                'is_owned_by_me' => $row['is_owned_by_me'],
                'content' => $row['content'],
                'remote_created_at' => $row['remote_created_at'],
                'metadata' => array_filter([
                    'participant_id' => $row['participant_id'],
                    'attachments' => $row['attachments'] ?: null,
                    // Sent from the platform's own inbox, or by its automatic
                    // replies. We can't tell those apart, so neither marks the
                    // conversation answered; only replies sent from Zilfu do.
                    'sent_outside_zilfu' => $row['is_owned_by_me'] && ! $this->sentFromZilfu($account, $row['remote_message_id']),
                ], fn ($value) => $value !== null),
                ...($row['is_owned_by_me'] ? ['author_username' => $account->handler] : $this->participant($messages, $account, $threadRoot, $row['participant_id'])),
            ]);
        }
    }

    /**
     * The conversation key for everything said between an account and one
     * person. It carries our account id, not the platform's: threadComments
     * matches on the key alone, and one Instagram account connected in two
     * spaces must still keep two separate conversations.
     */
    public static function threadRoot(Account $account, string $participantId): string
    {
        return "dm:{$account->id}:{$participantId}";
    }

    /**
     * Who the person is. The webhook carries only their id, so the profile is
     * looked up once per conversation and copied onto later messages.
     *
     * @return array{author_username?: ?string, author_name?: ?string, author_avatar?: ?string}
     */
    private function participant(MessageManager $messages, Account $account, string $threadRoot, string $participantId): array
    {
        $known = InboxComment::query()
            ->where('account_id', $account->id)
            ->where('thread_root_remote_id', $threadRoot)
            ->where('is_owned_by_me', false)
            ->where(fn ($q) => $q->whereNotNull('author_username')->orWhereNotNull('author_name'))
            ->latest('id')
            ->first(['author_username', 'author_name', 'author_avatar']);

        if ($known !== null) {
            return [
                'author_username' => $known->author_username,
                'author_name' => $known->author_name,
                'author_avatar' => $known->author_avatar,
            ];
        }

        try {
            $profile = $messages->driver($account->social)->fetchParticipant($account, $participantId);
        } catch (\Throwable $e) {
            // A missing name is cosmetic; the message itself must still land.
            report($e);
            $profile = null;
        }

        return $profile === null ? [] : [
            'author_username' => $profile['username'],
            'author_name' => $profile['name'],
            'author_avatar' => $profile['avatar'],
        ];
    }

    private function sentFromZilfu(Account $account, string $messageId): bool
    {
        return CommentReply::query()
            ->where('account_id', $account->id)
            ->where('metadata->platform_id', $messageId)
            ->exists();
    }

    /**
     * Whether the message is stored, and now marked removed.
     *
     * @param  array<string, mixed>  $row
     */
    private function markRemoved(Account $account, array $row): bool
    {
        $message = InboxComment::query()
            ->where('account_id', $account->id)
            ->where('remote_comment_id', $row['remote_message_id'])
            ->first();

        if ($message === null) {
            return false;
        }

        if ($message->removed_at === null) {
            $message->update(['removed_at' => now()]);
        }

        return true;
    }
}
