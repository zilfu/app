<?php

use App\Enums\AccountCapability;
use App\Enums\CommentReplyStatus;
use App\Enums\InboxCommentKind;
use App\Enums\InboxCommentStatus;
use App\Jobs\ProcessInboundComment;
use App\Jobs\ProcessInboundMessage;
use App\Jobs\PublishCommentReply;
use App\Models\Account;
use App\Models\CommentReply;
use App\Models\InboxComment;
use App\Models\Space;
use App\Services\Comments\InboxCommentWriter;
use App\Services\Messages\MessageManager;
use App\Services\OAuth\AccountScopes;
use App\Services\Publishing\PublishManager;
use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Facades\Http;

beforeEach(function () {
    config([
        'services.instagram.client_secret' => 'ig-secret',
        'services.facebook.client_secret' => 'fb-secret',
        'services.instagram.direct_messages' => true,
        'services.facebook.direct_messages' => true,
    ]);
});

function messagingPayload(string $object, string $ownerId, array $event): array
{
    return [
        'object' => $object,
        'entry' => [[
            'id' => $ownerId,
            'time' => 1765800000000,
            'messaging' => [array_replace_recursive([
                'sender' => ['id' => 'person-1'],
                'recipient' => ['id' => $ownerId],
                'timestamp' => 1765800000000,
                'message' => ['mid' => 'mid-1', 'text' => 'Do you ship to Italy?'],
            ], $event)],
        ]],
    ];
}

function postSignedWebhook($test, string $social, array $payload, string $secret)
{
    return $test->call('POST', "/webhooks/{$social}", [], [], [], [
        'CONTENT_TYPE' => 'application/json',
        'HTTP_X_HUB_SIGNATURE_256' => 'sha256='.hash_hmac('sha256', json_encode($payload), $secret),
    ], json_encode($payload));
}

function messageRow(array $overrides = []): array
{
    return array_merge([
        'social' => 'instagram',
        'remote_message_id' => 'mid-1',
        'owner_id' => 'ig-owner',
        'participant_id' => 'person-1',
        'is_owned_by_me' => false,
        'is_deleted' => false,
        'content' => 'Do you ship to Italy?',
        'attachments' => [],
        'remote_created_at' => now()->subHour()->toIso8601String(),
    ], $overrides);
}

function runInboundMessage(array $row): void
{
    (new ProcessInboundMessage($row))->handle(app(InboxCommentWriter::class), app(MessageManager::class));
}

function messageThread(Account $account, array $overrides = []): InboxComment
{
    return InboxComment::factory()->for($account)->message('person-1')->create(array_merge([
        'remote_comment_id' => 'mid-1',
        'remote_created_at' => now()->subHour(),
    ], $overrides));
}

it('dispatches an instagram direct message from the webhook', function () {
    Bus::fake();

    postSignedWebhook($this, 'instagram', messagingPayload('instagram', 'ig-owner', []), 'ig-secret')->assertOk();

    Bus::assertDispatched(ProcessInboundMessage::class, fn ($job) => $job->row['social'] === 'instagram'
        && $job->row['remote_message_id'] === 'mid-1'
        && $job->row['owner_id'] === 'ig-owner'
        && $job->row['participant_id'] === 'person-1'
        && $job->row['is_owned_by_me'] === false
        && $job->row['content'] === 'Do you ship to Italy?');
    Bus::assertNotDispatched(ProcessInboundComment::class);
});

it('ignores direct messages while they are switched off', function () {
    Bus::fake();
    config(['services.instagram.direct_messages' => false]);

    postSignedWebhook($this, 'instagram', messagingPayload('instagram', 'ig-owner', []), 'ig-secret')->assertOk();

    Bus::assertNotDispatched(ProcessInboundMessage::class);
});

it('reads a page echo as our own message to the person', function () {
    Bus::fake();

    $payload = messagingPayload('page', 'page-1', [
        'sender' => ['id' => 'page-1'],
        'recipient' => ['id' => 'person-1'],
        'message' => ['mid' => 'mid-2', 'text' => 'Yes we do', 'is_echo' => true],
    ]);

    postSignedWebhook($this, 'facebook', $payload, 'fb-secret')->assertOk();

    Bus::assertDispatched(ProcessInboundMessage::class, fn ($job) => $job->row['social'] === 'facebook'
        && $job->row['participant_id'] === 'person-1'
        && $job->row['is_owned_by_me'] === true);
});

it('skips messaging events that carry no message', function () {
    Bus::fake();

    $payload = messagingPayload('instagram', 'ig-owner', []);
    unset($payload['entry'][0]['messaging'][0]['message']);
    $payload['entry'][0]['messaging'][0]['read'] = ['mid' => 'mid-1'];

    postSignedWebhook($this, 'instagram', $payload, 'ig-secret')->assertOk();

    Bus::assertNotDispatched(ProcessInboundMessage::class);
});

it('stores a direct message as an open conversation with the sender profile', function () {
    $account = Account::factory()->instagram()->create(['sid' => 'ig-owner']);

    Http::fake([
        'graph.instagram.com/v22.0/person-1*' => Http::response([
            'name' => 'Ada Lovelace',
            'username' => 'ada',
            'profile_pic' => 'https://cdn.test/ada.jpg',
        ]),
    ]);

    runInboundMessage(messageRow());

    $message = InboxComment::sole();

    expect($message->kind)->toBe(InboxCommentKind::Message)
        ->and($message->account_id)->toBe($account->id)
        ->and($message->post_id)->toBeNull()
        ->and($message->status)->toBe(InboxCommentStatus::Open)
        ->and($message->thread_root_remote_id)->toBe("dm:{$account->id}:person-1")
        ->and($message->author_username)->toBe('ada')
        ->and($message->author_name)->toBe('Ada Lovelace')
        ->and($message->metadata['participant_id'])->toBe('person-1');
});

it('looks the sender up once and groups their messages into one conversation', function () {
    $account = Account::factory()->instagram()->create(['sid' => 'ig-owner']);

    Http::fake([
        'graph.instagram.com/v22.0/person-1*' => Http::response(['username' => 'ada']),
    ]);

    runInboundMessage(messageRow(['remote_created_at' => now()->subHours(2)->toIso8601String()]));
    runInboundMessage(messageRow(['remote_message_id' => 'mid-2', 'content' => 'Hello?']));

    Http::assertSentCount(1);

    expect(InboxComment::query()->conversationLeads()->count())->toBe(1)
        ->and(InboxComment::query()->where('remote_comment_id', 'mid-2')->value('author_username'))->toBe('ada');
});

it('marks the conversation replied when a message sent from zilfu echoes back', function () {
    $account = Account::factory()->instagram()->create(['sid' => 'ig-owner']);
    $lead = messageThread($account);
    CommentReply::factory()->create([
        'inbox_comment_id' => $lead->id,
        'account_id' => $account->id,
        'status' => CommentReplyStatus::Processing,
        'metadata' => ['platform_id' => 'mid-2'],
    ]);

    runInboundMessage(messageRow([
        'remote_message_id' => 'mid-2',
        'is_owned_by_me' => true,
        'content' => 'Yes we do',
        'remote_created_at' => now()->toIso8601String(),
    ]));

    expect($lead->fresh()->status)->toBe(InboxCommentStatus::Replied)
        ->and(InboxComment::query()->where('remote_comment_id', 'mid-2')->sole()->is_owned_by_me)->toBeTrue();
});

it('keeps the conversation open after a message sent outside zilfu, which may be an automatic reply', function () {
    $account = Account::factory()->facebook()->create(['sid' => 'page-1']);
    $lead = messageThread($account);

    runInboundMessage(messageRow([
        'social' => 'facebook',
        'owner_id' => 'page-1',
        'remote_message_id' => 'mid-auto',
        'is_owned_by_me' => true,
        'content' => 'Thanks for your message! We reply within a day.',
        'remote_created_at' => now()->toIso8601String(),
    ]));

    expect($lead->fresh()->status)->toBe(InboxCommentStatus::Open)
        ->and(InboxComment::query()->where('remote_comment_id', 'mid-auto')->sole()->is_owned_by_me)->toBeTrue();
});

it('waits for a message when its deletion arrives first', function () {
    Account::factory()->instagram()->create(['sid' => 'ig-owner']);

    $job = (new ProcessInboundMessage(messageRow(['is_deleted' => true])))->withFakeQueueInteractions();
    $job->handle(app(InboxCommentWriter::class), app(MessageManager::class));

    $job->assertReleased();
});

it('keeps a deleted message deleted when the platform delivers it again', function () {
    $account = Account::factory()->instagram()->create(['sid' => 'ig-owner']);
    $lead = messageThread($account, ['removed_at' => now()]);

    runInboundMessage(messageRow());

    expect($lead->fresh()->removed_at)->not->toBeNull();
});

it('subscribes comments on their own when the token lacks the messaging permission', function () {
    Http::fake(function ($request) {
        return str_contains($request['subscribed_fields'], 'messages')
            ? Http::response(['error' => ['code' => 10]], 403)
            : Http::response(['success' => true]);
    });

    $account = Account::factory()->instagram()->create();

    (new App\Jobs\SubscribeInstagramWebhooks($account))->handle();

    Http::assertSent(fn ($request) => $request['subscribed_fields'] === 'comments');
});

it('marks a message removed when the person deletes it', function () {
    $account = Account::factory()->instagram()->create(['sid' => 'ig-owner']);
    $lead = messageThread($account);

    runInboundMessage(messageRow(['is_deleted' => true]));

    expect($lead->fresh()->removed_at)->not->toBeNull();
});

it('gives every space that connected the account its own conversation', function () {
    $first = Account::factory()->instagram()->create(['sid' => 'ig-owner']);
    $second = Account::factory()->instagram()->create(['sid' => 'ig-owner']);

    Http::fake(['graph.instagram.com/*' => Http::response(['username' => 'ada'])]);

    runInboundMessage(messageRow());

    expect(InboxComment::query()->where('account_id', $first->id)->count())->toBe(1)
        ->and(InboxComment::query()->where('account_id', $second->id)->count())->toBe(1)
        ->and(InboxComment::query()->distinct()->count('thread_root_remote_id'))->toBe(2);
});

it('queues a reply to a direct message inside the reply window', function () {
    Bus::fake();

    $space = Space::factory()->create();
    $account = Account::factory()->for($space)->instagram()->create();
    $lead = messageThread($account);

    $this->actingAs($space->user)
        ->postJson("/spaces/{$space->id}/inbox/{$lead->id}/reply", ['content' => 'Yes, in 3 days.'])
        ->assertSuccessful();

    Bus::assertDispatched(PublishCommentReply::class);
});

it('still lets you answer a person whose first message was deleted', function () {
    Bus::fake();

    $space = Space::factory()->create();
    $account = Account::factory()->for($space)->instagram()->create();
    $lead = messageThread($account, ['removed_at' => now()]);

    $this->actingAs($space->user)
        ->postJson("/spaces/{$space->id}/inbox/{$lead->id}/reply", ['content' => 'Hi!'])
        ->assertSuccessful();
});

it('refuses a reply once the 24 hour window has closed', function () {
    Bus::fake();

    $space = Space::factory()->create();
    $account = Account::factory()->for($space)->instagram()->create();
    $lead = messageThread($account, ['remote_created_at' => now()->subHours(25)]);

    $this->actingAs($space->user)
        ->postJson("/spaces/{$space->id}/inbox/{$lead->id}/reply", ['content' => 'Sorry for the wait'])
        ->assertStatus(422);

    Bus::assertNotDispatched(PublishCommentReply::class);
});

it('refuses a reply while direct messages are switched off', function () {
    Bus::fake();
    config(['services.facebook.direct_messages' => false]);

    $space = Space::factory()->create();
    $account = Account::factory()->for($space)->facebook()->create();
    $lead = messageThread($account);

    $this->actingAs($space->user)
        ->postJson("/spaces/{$space->id}/inbox/{$lead->id}/reply", ['content' => 'Hi'])
        ->assertStatus(422);
});

it('holds instagram messages to 1000 bytes', function () {
    Bus::fake();

    $space = Space::factory()->create();
    $account = Account::factory()->for($space)->instagram()->create();
    $lead = messageThread($account);

    // 300 four-byte emoji: 300 characters, 1200 bytes.
    $this->actingAs($space->user)
        ->postJson("/spaces/{$space->id}/inbox/{$lead->id}/reply", ['content' => str_repeat('😀', 300)])
        ->assertStatus(422)
        ->assertJsonValidationErrors('content');
});

it('sends an instagram reply to the person and echoes it into the conversation', function () {
    Http::fake([
        'graph.instagram.com/v22.0/me/messages' => Http::response(['recipient_id' => 'person-1', 'message_id' => 'mid-sent']),
    ]);

    $account = Account::factory()->instagram()->create(['sid' => 'ig-owner']);
    $lead = messageThread($account);
    $reply = CommentReply::factory()->create([
        'inbox_comment_id' => $lead->id,
        'account_id' => $account->id,
        'reply_to_remote_id' => 'mid-1',
        'content' => 'Yes, in 3 days.',
        'status' => CommentReplyStatus::Draft,
    ]);

    (new PublishCommentReply($reply))->handle(app(PublishManager::class));

    Http::assertSent(fn ($request) => $request['recipient'] === ['id' => 'person-1']
        && $request['message'] === ['text' => 'Yes, in 3 days.']);

    $echo = InboxComment::query()->where('remote_comment_id', 'mid-sent')->sole();

    expect($reply->fresh()->status)->toBe(CommentReplyStatus::Published)
        ->and($echo->kind)->toBe(InboxCommentKind::Message)
        ->and($echo->is_owned_by_me)->toBeTrue()
        ->and($echo->thread_root_remote_id)->toBe($lead->thread_root_remote_id)
        ->and($lead->fresh()->status)->toBe(InboxCommentStatus::Replied);
});

it('sends a facebook reply as a response from the page', function () {
    Http::fake([
        'graph.facebook.com/v22.0/page-1/messages' => Http::response(['recipient_id' => 'person-1', 'message_id' => 'mid-sent']),
    ]);

    $account = Account::factory()->facebook()->create(['sid' => 'page-1']);
    $lead = messageThread($account);
    $reply = CommentReply::factory()->create([
        'inbox_comment_id' => $lead->id,
        'account_id' => $account->id,
        'reply_to_remote_id' => 'mid-1',
        'status' => CommentReplyStatus::Draft,
    ]);

    (new PublishCommentReply($reply))->handle(app(PublishManager::class));

    Http::assertSent(fn ($request) => $request['messaging_type'] === 'RESPONSE'
        && $request['recipient'] === ['id' => 'person-1']);

    expect($reply->fresh()->status)->toBe(CommentReplyStatus::Published);
});

it('fails a reply the platform refuses for a closed window without blaming the permission', function () {
    Http::fake([
        'graph.instagram.com/v22.0/me/messages' => Http::response(['error' => [
            'message' => 'This message is sent outside of allowed window.',
            'type' => 'OAuthException',
            'code' => 10,
            'error_subcode' => 2534022,
        ]], 400),
    ]);

    $account = Account::factory()->instagram()->create(['sid' => 'ig-owner']);
    $lead = messageThread($account);
    $reply = CommentReply::factory()->create([
        'inbox_comment_id' => $lead->id,
        'account_id' => $account->id,
        'reply_to_remote_id' => 'mid-1',
        'status' => CommentReplyStatus::Draft,
    ]);

    (new PublishCommentReply($reply))->handle(app(PublishManager::class));

    expect($reply->fresh()->status)->toBe(CommentReplyStatus::Error)
        ->and($reply->fresh()->metadata['error'])->toContain('24 hours')
        ->and(app(AccountScopes::class)->lacks($account->fresh(), AccountCapability::DirectMessages))->toBeFalse();
});

it('fails a queued reply whose window closed while it waited', function () {
    Http::fake();

    $account = Account::factory()->instagram()->create(['sid' => 'ig-owner']);
    $lead = messageThread($account, ['remote_created_at' => now()->subHours(25)]);
    $reply = CommentReply::factory()->create([
        'inbox_comment_id' => $lead->id,
        'account_id' => $account->id,
        'reply_to_remote_id' => 'mid-1',
        'status' => CommentReplyStatus::Draft,
    ]);

    (new PublishCommentReply($reply))->handle(app(PublishManager::class));

    Http::assertNothingSent();
    expect($reply->fresh()->status)->toBe(CommentReplyStatus::Error);
});

it('ships the kind and reply window on the opened conversation', function () {
    $space = Space::factory()->create();
    $account = Account::factory()->for($space)->instagram()->create();
    $lead = messageThread($account, ['remote_created_at' => now()->subHour()]);

    $this->actingAs($space->user)
        ->withCookie('space_id', (string) $space->id)
        ->get("/inbox/{$lead->id}")
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('selected.kind', 'message')
            ->where('selected.reply_window_ends_at', $lead->remote_created_at->addHours(24)->toIso8601String())
        );
});

it('hides the text of a deleted message from the list preview', function () {
    $space = Space::factory()->create();
    $account = Account::factory()->for($space)->instagram()->create();
    messageThread($account, ['content' => 'my home address', 'removed_at' => now()]);

    $this->actingAs($space->user)
        ->withCookie('space_id', (string) $space->id)
        ->get('/inbox')
        ->assertOk()
        ->assertInertia(fn ($page) => $page->loadDeferredProps(fn ($reload) => $reload
            ->where('comments.data.0.content', null)
            ->where('comments.data.0.last_message.content', 'Message deleted')
        ));
});
