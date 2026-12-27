<?php

namespace App\Mcp\Tools\Inbox;

use App\Mcp\Tools\Concerns\ChargesPublishBudget;
use App\Mcp\Tools\Concerns\DescribesConversations;
use App\Mcp\Tools\Concerns\FindsCommentInSpace;
use App\Rules\CommentContentLength;
use App\Services\Comments\CommentReplier;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Illuminate\Support\Facades\Gate;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Attributes\Title;
use Laravel\Mcp\Server\Tool;
use Laravel\Mcp\Server\Tools\Annotations\IsDestructive;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Symfony\Component\HttpKernel\Exception\HttpException;

#[Description('Answer a comment. The reply is public, goes out right away, and cannot be changed or deleted from Zilfu. Show the person the exact text and wait for their OK before each call. Text only, on Instagram, Facebook, and Threads. Only for people who can publish posts. The reply is sent in the background, so call get-comment-tool afterwards to see whether it went out.')]
#[Title('Reply to a comment')]
#[IsDestructive(false)]
#[IsOpenWorld]
class ReplyToCommentTool extends Tool
{
    use ChargesPublishBudget;
    use DescribesConversations;
    use FindsCommentInSpace;

    public function handle(Request $request, CommentReplier $replier): Response
    {
        [$space, $comment] = $this->findCommentInSpace($request);

        if (! Gate::allows('editPosts', $space)) {
            return Response::error('You cannot open the inbox of this space.');
        }

        // Stricter than the inbox, where someone who can only write drafts may
        // reply. Teams connect an assistant as such a person so that nothing it
        // writes goes out before someone has read it.
        if (! Gate::allows('publishPosts', $space)) {
            return Response::error('You cannot publish in this space, so an assistant cannot reply for you. Send the reply from the inbox in Zilfu instead.');
        }

        if ($comment === null) {
            return Response::error('Comment not found in this space.');
        }

        $validated = $request->validate([
            'content' => ['required', 'string', new CommentContentLength(
                CommentContentLength::for($comment->account->social),
            )],
        ]);

        if (($retryAfter = $this->chargePublishBudget($request)) !== null) {
            return Response::error("Too many replies sent. Try again in {$retryAfter} seconds.");
        }

        try {
            $reply = $replier->send($comment, $request->user(), $validated['content']);
        } catch (HttpException $e) {
            return Response::error($e->getMessage());
        }

        return Response::text(json_encode([
            'data' => [
                'id' => $reply->id,
                'comment_id' => $comment->id,
                'content' => $reply->content,
                'status' => $this->replyStatus($reply->status),
            ],
        ]));
    }

    /**
     * @return array<string, JsonSchema>
     */
    public function schema(JsonSchema $schema): array
    {
        return [
            'space_id' => $schema->integer()
                ->required()
                ->description('The ID of the space the comment belongs to.'),
            'comment_id' => $schema->integer()
                ->required()
                ->description('The ID of the comment, from list-comments-tool.'),
            'content' => $schema->string()
                ->required()
                ->description('The reply, as plain text. Length limit: threads 500, instagram 2200, facebook 8000.'),
        ];
    }
}
