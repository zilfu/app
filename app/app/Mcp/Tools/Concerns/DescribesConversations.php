<?php

namespace App\Mcp\Tools\Concerns;

use App\Enums\CommentReplyStatus;
use App\Enums\InboxCommentStatus;
use App\Http\Resources\InboxCommentResource;
use App\Models\InboxComment;
use Illuminate\Support\Arr;
use Illuminate\Support\Collection;

/**
 * Inbox conversations, in words an assistant can use instead of the numbers the
 * app's own pages read.
 */
trait DescribesConversations
{
    /** @var array<string, InboxCommentStatus> */
    private const STATUSES = [
        'needs_reply' => InboxCommentStatus::Open,
        'replied' => InboxCommentStatus::Replied,
        'ignored' => InboxCommentStatus::Archived,
    ];

    /**
     * What to load to describe conversations of these accounts.
     *
     * One social account can be connected in several spaces, and its comments
     * have the same thread id in each. So the thread is limited to the accounts
     * the person can open.
     *
     * @param  Collection<int, int>  $accountIds
     * @return array<int|string, mixed>
     */
    private function conversationRelations(Collection $accountIds): array
    {
        return [
            'account',
            'post',
            'threadComments' => fn ($query) => $query->whereIn('account_id', $accountIds),
            'threadComments.replies',
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function describeConversation(InboxComment $lead, bool $withThread): array
    {
        $data = InboxCommentResource::make($lead)->resolve();

        return [
            ...Arr::only($data, ['id', 'author_username', 'author_name', 'content', 'permalink', 'remote_created_at', 'latest_activity_at']),
            'status' => array_search($data['status'], self::STATUSES, true),
            'account' => Arr::only($data['account'], ['id', 'social', 'display_name', 'handler']),
            'post' => $data['post'] === null ? null : Arr::only($data['post'], ['id', 'preview', 'permalink']),
            ...$withThread
                ? ['thread' => $data['thread']->map(fn (array $turn) => $this->describeTurn($turn))->all()]
                : ['last_message' => [
                    'from' => $data['last_message']['is_owned'] ? 'us' : 'them',
                    'content' => $data['last_message']['content'],
                ]],
        ];
    }

    /**
     * @param  array<string, mixed>  $turn
     * @return array<string, mixed>
     */
    private function describeTurn(array $turn): array
    {
        return [
            'from' => $turn['direction'] === 'outgoing' ? 'us' : 'them',
            ...Arr::only($turn, ['author_username', 'content', 'at', 'permalink']),
            // A turn that came from the network has no status of its own.
            'status' => $turn['status'] === null ? 'published' : $this->replyStatus($turn['status']),
            'error' => $turn['error'],
        ];
    }

    private function replyStatus(CommentReplyStatus $status): string
    {
        return match ($status) {
            CommentReplyStatus::Draft => 'queued',
            CommentReplyStatus::Processing => 'sending',
            CommentReplyStatus::Published => 'published',
            CommentReplyStatus::Error => 'failed',
        };
    }
}
