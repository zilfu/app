<?php

namespace App\Ai\Tools;

use App\Enums\PostCreatedWith;
use App\Mcp\Tools\Posts\CreatePostsTool;
use Illuminate\Support\Facades\Cache;
use Laravel\Ai\Approvals\Approval;
use Laravel\Ai\Tools\McpServerTool;
use Laravel\Ai\Tools\Request;

/**
 * The MCP post tool, but posts that would go out wait for the person to
 * confirm.
 *
 * Drafts are saved without asking.
 */
class CreatePostsWithConfirmation extends McpServerTool
{
    public function __construct(CreatePostsTool $tool)
    {
        $tool->createdWith = PostCreatedWith::Assistant;

        parent::__construct($tool);
    }

    /**
     * Get the cache key that marks a tool call as run.
     */
    public static function ranKey(int|string $userId, string $toolCallId): string
    {
        return "assistant:ran:{$userId}:".hash('sha256', $toolCallId);
    }

    /**
     * Run a tool call once, however often the browser sends it.
     *
     * When the response to a confirmation gets lost, the browser would ask
     * again for a post that already exists.
     */
    public function handle(Request $request): string
    {
        $id = $request->toolCallId();

        if ($id !== null && ! Cache::add(self::ranKey(auth()->id(), $id), true, now()->addDay())) {
            return 'This request was already carried out once and was not run again. Look the posts up before trying again.';
        }

        return parent::handle($request);
    }

    protected function needsApproval(Request $request): Approval|bool
    {
        return $request->boolean('is_draft')
            ? false
            : Approval::required('Publishing or scheduling a post needs your confirmation.');
    }
}
