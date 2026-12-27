<?php

namespace App\Mcp\Tools\Concerns;

use App\Models\InboxComment;
use App\Models\Space;
use Illuminate\Validation\Rule;
use Laravel\Mcp\Request;

trait FindsCommentInSpace
{
    /**
     * Load the space named in the call, and the comment that stands for the
     * conversation. The comment is null when the space has no such comment. The
     * tool still checks what the person may do.
     *
     * @return array{0: Space, 1: InboxComment|null}
     *
     * @throws \Illuminate\Validation\ValidationException
     */
    private function findCommentInSpace(Request $request): array
    {
        $ids = [
            'space_id' => $request->get('space_id'),
            'comment_id' => $request->get('comment_id'),
        ];

        validator(
            $ids,
            [
                'space_id' => ['required', 'integer', Rule::exists('spaces', 'id')->whereNull('deleted_at')],
                'comment_id' => ['required', 'integer'],
            ],
            ['space_id.exists' => 'Space not found.'],
        )->validate();

        $space = Space::find($ids['space_id']);

        $comment = InboxComment::query()
            ->whereIn('account_id', $space->accounts()->select('id'))
            ->find($ids['comment_id']);

        return [$space, $comment?->conversationLead()];
    }
}
