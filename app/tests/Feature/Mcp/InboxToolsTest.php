<?php

use App\Enums\CommentReplyStatus;
use App\Enums\InboxCommentStatus;
use App\Enums\OrganizationRole;
use App\Jobs\PublishCommentReply;
use App\Mcp\Servers\SocialMediaServer;
use App\Mcp\Tools\Inbox\GetCommentTool;
use App\Mcp\Tools\Inbox\ListCommentsTool;
use App\Mcp\Tools\Inbox\ReplyToCommentTool;
use App\Models\Account;
use App\Models\CommentReply;
use App\Models\InboxComment;
use App\Models\Post;
use App\Models\Space;
use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Queue;

beforeEach(function () {
    Cache::flush();
    Queue::fake();
});

/**
 * Create a comment on a post in a new space.
 *
 * @param  array<string, mixed>  $attributes
 * @return array{0: Space, 1: InboxComment}
 */
function mcpInboxComment(array $attributes = [], string $network = 'threads'): array
{
    $space = Space::factory()->create();
    $account = Account::factory()->for($space)->{$network}()->create();

    return [$space, InboxComment::factory()->for($account)->create($attributes)];
}

function mcpInboxMember(Space $space, OrganizationRole $role): User
{
    $user = User::factory()->create();
    $space->members()->attach($user->id, [
        'permissions' => array_map(fn ($permission) => $permission->value, $role->permissions()),
        'joined_at' => now(),
    ]);

    return $user;
}

describe('list-comments-tool', function () {
    it('lists the conversations that need a reply, newest activity first', function () {
        [$space, $older] = mcpInboxComment(['content' => 'Older question', 'remote_created_at' => now()->subDay()]);
        InboxComment::factory()->for($older->account)->create(['content' => 'Newer question']);
        InboxComment::factory()->for($older->account)->create(['content' => 'Already answered', 'status' => InboxCommentStatus::Replied]);

        SocialMediaServer::actingAs($space->user)
            ->tool(ListCommentsTool::class, ['space_id' => $space->id])
            ->assertOk()
            ->assertSee(['Newer question', 'Older question', '"status":"needs_reply"', '"total":2'])
            ->assertDontSee('Already answered');
    });

    it('filters by status', function (string $status, string $seen) {
        [$space, $comment] = mcpInboxComment(['content' => 'Open one']);
        InboxComment::factory()->for($comment->account)->create(['content' => 'Replied one', 'status' => InboxCommentStatus::Replied]);
        InboxComment::factory()->for($comment->account)->create(['content' => 'Ignored one', 'status' => InboxCommentStatus::Archived]);

        SocialMediaServer::actingAs($space->user)
            ->tool(ListCommentsTool::class, ['space_id' => $space->id, 'status' => $status])
            ->assertOk()
            ->assertSee([$seen, '"status":"'.$status.'"', '"total":1']);
    })->with([
        ['needs_reply', 'Open one'],
        ['replied', 'Replied one'],
        ['ignored', 'Ignored one'],
    ]);

    it('filters by account', function () {
        [$space, $comment] = mcpInboxComment(['content' => 'On threads']);
        $instagram = Account::factory()->for($space)->instagram()->create();
        InboxComment::factory()->for($instagram)->create(['content' => 'On instagram']);

        SocialMediaServer::actingAs($space->user)
            ->tool(ListCommentsTool::class, ['space_id' => $space->id, 'account_id' => $instagram->id])
            ->assertOk()
            ->assertSee('On instagram')
            ->assertDontSee('On threads');
    });

    it('says so when a network has no comments in the inbox', function () {
        $space = Space::factory()->create();
        $account = Account::factory()->for($space)->linkedin()->create();

        SocialMediaServer::actingAs($space->user)
            ->tool(ListCommentsTool::class, ['space_id' => $space->id, 'account_id' => $account->id])
            ->assertHasErrors(['Zilfu does not collect comments from linkedin. It collects them from: threads, instagram, facebook.']);
    });

    it('refuses an account from another space', function () {
        [$space] = mcpInboxComment();
        [, $foreign] = mcpInboxComment();

        SocialMediaServer::actingAs($space->user)
            ->tool(ListCommentsTool::class, ['space_id' => $space->id, 'account_id' => $foreign->account_id])
            ->assertHasErrors(['Account does not belong to this space.']);
    });

    it('refuses someone who cannot open the inbox', function (?OrganizationRole $role) {
        [$space] = mcpInboxComment();
        $user = $role === null ? User::factory()->create() : mcpInboxMember($space, $role);

        SocialMediaServer::actingAs($user)
            ->tool(ListCommentsTool::class, ['space_id' => $space->id])
            ->assertHasErrors(['You cannot open the inbox of this space.']);
    })->with([
        'a stranger' => null,
        'an approver' => OrganizationRole::Approver,
    ]);
});

describe('get-comment-tool', function () {
    it('returns the comment, its post and the replies with their status', function () {
        [$space, $comment] = mcpInboxComment(['content' => 'Do you ship to Italy?', 'remote_created_at' => now()->subHour()]);
        $post = Post::factory()->for($comment->account)->for($space->user)->create(['content' => 'Our new menu']);
        $comment->update(['post_id' => $post->id]);
        CommentReply::factory()->create([
            'inbox_comment_id' => $comment->id,
            'account_id' => $comment->account_id,
            'user_id' => $space->user->id,
            'content' => 'Yes, we do.',
            'status' => CommentReplyStatus::Error,
            'metadata' => ['error' => 'The network refused it.'],
        ]);

        SocialMediaServer::actingAs($space->user)
            ->tool(GetCommentTool::class, ['space_id' => $space->id, 'comment_id' => $comment->id])
            ->assertOk()
            ->assertSee([
                'Do you ship to Italy?',
                'Our new menu',
                '"from":"us"',
                'Yes, we do.',
                '"status":"failed","error":"The network refused it."',
            ]);
    });

    it('opens the whole conversation from a later comment', function () {
        [$space, $lead] = mcpInboxComment(['content' => 'First question', 'remote_created_at' => now()->subHour()]);
        $later = InboxComment::factory()->for($lead->account)->inThread($lead->thread_root_remote_id)->create(['content' => 'Any news?']);

        SocialMediaServer::actingAs($space->user)
            ->tool(GetCommentTool::class, ['space_id' => $space->id, 'comment_id' => $later->id])
            ->assertOk()
            ->assertSee(['"id":'.$lead->id, 'First question', 'Any news?']);
    });

    it('leaves out what another space wrote about the same comment', function () {
        [$space, $comment] = mcpInboxComment();
        [$other, $copy] = mcpInboxComment([
            'remote_comment_id' => $comment->remote_comment_id,
            'thread_root_remote_id' => $comment->thread_root_remote_id,
        ]);
        CommentReply::factory()->create([
            'inbox_comment_id' => $copy->id,
            'account_id' => $copy->account_id,
            'user_id' => $other->user->id,
            'content' => 'Reply from another team',
        ]);

        SocialMediaServer::actingAs($space->user)
            ->tool(GetCommentTool::class, ['space_id' => $space->id, 'comment_id' => $comment->id])
            ->assertOk()
            ->assertDontSee('Reply from another team');
    });

    it('does not find a comment of another space', function () {
        [$space] = mcpInboxComment();
        [, $foreign] = mcpInboxComment();

        SocialMediaServer::actingAs($space->user)
            ->tool(GetCommentTool::class, ['space_id' => $space->id, 'comment_id' => $foreign->id])
            ->assertHasErrors(['Comment not found in this space.']);
    });

    it('refuses someone outside the space', function () {
        [$space, $comment] = mcpInboxComment();

        SocialMediaServer::actingAs(User::factory()->create())
            ->tool(GetCommentTool::class, ['space_id' => $space->id, 'comment_id' => $comment->id])
            ->assertHasErrors(['You cannot open the inbox of this space.']);
    });
});

describe('reply-to-comment-tool', function () {
    it('queues a reply to the latest comment of the conversation', function (string $network) {
        [$space, $comment] = mcpInboxComment(['remote_created_at' => now()->subHour()], $network);
        $latest = InboxComment::factory()->for($comment->account)->inThread($comment->thread_root_remote_id)->create();

        SocialMediaServer::actingAs($space->user)
            ->tool(ReplyToCommentTool::class, ['space_id' => $space->id, 'comment_id' => $comment->id, 'content' => 'Thank you!'])
            ->assertOk()
            ->assertSee(['"comment_id":'.$comment->id, '"content":"Thank you!"', '"status":"queued"']);

        $reply = CommentReply::sole();

        expect($reply->inbox_comment_id)->toBe($comment->id)
            ->and($reply->user_id)->toBe($space->user->id)
            ->and($reply->reply_to_remote_id)->toBe($latest->remote_comment_id);

        Queue::assertPushed(PublishCommentReply::class, fn (PublishCommentReply $job) => $job->reply->is($reply) && $job->notifyOnFailure);
    })->with(['threads', 'instagram', 'facebook']);

    it('lets a publisher reply', function () {
        [$space, $comment] = mcpInboxComment();

        SocialMediaServer::actingAs(mcpInboxMember($space, OrganizationRole::Publisher))
            ->tool(ReplyToCommentTool::class, ['space_id' => $space->id, 'comment_id' => $comment->id, 'content' => 'Thank you!'])
            ->assertOk();

        Queue::assertPushed(PublishCommentReply::class);
    });

    it('lets a creator read comments but not reply', function () {
        [$space, $comment] = mcpInboxComment(['content' => 'A question']);
        $creator = mcpInboxMember($space, OrganizationRole::Creator);

        SocialMediaServer::actingAs($creator)
            ->tool(ListCommentsTool::class, ['space_id' => $space->id])
            ->assertOk()
            ->assertSee('A question');

        SocialMediaServer::actingAs($creator)
            ->tool(ReplyToCommentTool::class, ['space_id' => $space->id, 'comment_id' => $comment->id, 'content' => 'Thank you!'])
            ->assertHasErrors(['You cannot publish in this space, so an assistant cannot reply for you. Send the reply from the inbox in Zilfu instead.']);

        expect(CommentReply::count())->toBe(0);
        Queue::assertNotPushed(PublishCommentReply::class);
    });

    it('refuses a reply that cannot go out', function (array $comment, string $network, string $content, string $error) {
        [$space, $comment] = mcpInboxComment($comment, $network);

        SocialMediaServer::actingAs($space->user)
            ->tool(ReplyToCommentTool::class, ['space_id' => $space->id, 'comment_id' => $comment->id, 'content' => $content])
            ->assertHasErrors([$error]);

        Queue::assertNotPushed(PublishCommentReply::class);
    })->with([
        'an empty reply' => [[], 'threads', '', 'The content field is required.'],
        'a reply over the limit' => [[], 'threads', str_repeat('a', 501), 'cannot exceed 500 characters'],
        'a removed comment' => [['removed_at' => '2031-01-01 00:00:00'], 'threads', 'Hi', 'This comment was removed and can no longer be replied to.'],
    ]);

    it('does not find a comment of another space', function () {
        [$space] = mcpInboxComment();
        [, $foreign] = mcpInboxComment();

        SocialMediaServer::actingAs($space->user)
            ->tool(ReplyToCommentTool::class, ['space_id' => $space->id, 'comment_id' => $foreign->id, 'content' => 'Hi'])
            ->assertHasErrors(['Comment not found in this space.']);

        Queue::assertNotPushed(PublishCommentReply::class);
    });

    it('shares the limit for publishing', function () {
        [$space, $comment] = mcpInboxComment();
        $call = fn () => SocialMediaServer::actingAs($space->user)
            ->tool(ReplyToCommentTool::class, ['space_id' => $space->id, 'comment_id' => $comment->id, 'content' => 'Hi']);

        for ($i = 0; $i < 30; $i++) {
            $call()->assertOk();
        }

        $call()->assertHasErrors(['Too many replies sent.']);

        expect(CommentReply::count())->toBe(30);
    });
});
