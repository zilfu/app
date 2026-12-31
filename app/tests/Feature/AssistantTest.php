<?php

use App\Ai\Agents\Assistant;
use App\Enums\PostCreatedWith;
use App\Features\AssistantChat;
use App\Features\Flags;
use App\Models\Account;
use App\Models\Post;
use App\Models\Space;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Laravel\Ai\Messages\AssistantMessage;
use Laravel\Ai\Messages\ToolResultMessage;
use Laravel\Ai\Messages\UserMessage;
use Laravel\Ai\Responses\Data\ToolCall;
use Laravel\Pennant\Feature;

beforeEach(function () {
    $this->space = Space::factory()->create();
    $this->account = Account::factory()->threads()->for($this->space)->create();

    config(['ai.default' => 'anthropic', 'ai.providers.anthropic.key' => 'test-key']);

    // The default store is in memory, and doesn't last across the requests of a
    // test.
    config(['pennant.default' => 'database']);

    Feature::for($this->space->user)->activate(AssistantChat::class);
});

/**
 * A message as `useChat` sends it.
 */
function userMessage(string $text, array $extra = []): array
{
    return ['id' => 'u'.md5($text), 'role' => 'user', 'parts' => [['type' => 'text', 'text' => $text]], ...$extra];
}

/**
 * The arguments of a call that creates a post for the test account.
 *
 * @return array<string, mixed>
 */
function postArguments(array $overrides = []): array
{
    return [
        'space_id' => test()->space->id,
        'items' => [[
            'account_id' => test()->account->id,
            'social' => 'threads',
            'main' => ['content' => 'Written in the chat'],
        ]],
        ...$overrides,
    ];
}

/**
 * Send a conversation as the space owner, and get the streamed parts.
 *
 * @return list<array<string, mixed>>
 */
function chat(array $messages): array
{
    $response = test()->actingAs(test()->space->user)
        ->withCookie('space_id', (string) test()->space->id)
        ->post('/assistant/messages', ['messages' => $messages])
        ->assertOk();

    expect($response->headers->get('Content-Type'))->toStartWith('text/event-stream');

    $lines = array_values(array_filter(explode("\n\n", $response->streamedContent())));

    expect(array_pop($lines))->toBe('data: [DONE]');

    return array_map(fn (string $line) => json_decode(substr($line, 6), true), $lines);
}

/**
 * Get the streamed parts of one type.
 */
function partsOf(array $parts, string $type): array
{
    return array_values(array_filter($parts, fn (array $part) => $part['type'] === $type));
}

it('shows the page as enabled when the provider has a key', function () {
    $this->actingAs($this->space->user)
        ->withCookie('space_id', (string) $this->space->id)
        ->get('/assistant')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('assistant')
            ->where('enabled', true)
            ->where('timezone', 'UTC')
            ->where('space_id', $this->space->id)
            ->where('accounts.data.0.id', $this->account->id));
});

it('shows the page as disabled when the key is missing or blank', function (?string $key) {
    config(['ai.providers.anthropic.key' => $key]);

    $this->actingAs($this->space->user)
        ->get('/assistant')
        ->assertOk()
        ->assertInertia(fn ($page) => $page->component('assistant')->where('enabled', false));
})->with([null, '']);

it('follows the configured provider, not any key that happens to be set', function () {
    config(['ai.default' => 'openai', 'ai.providers.openai.key' => null]);

    expect(Assistant::enabled())->toBeFalse();
});

it('refuses messages while the assistant is disabled', function () {
    config(['ai.providers.anthropic.key' => null]);
    Assistant::fake();

    $this->actingAs($this->space->user)
        ->post('/assistant/messages', ['messages' => [userMessage('Hello')]])
        ->assertStatus(503);

    Assistant::assertNeverPrompted();
});

it('requires a signed-in user', function () {
    $this->get('/assistant')->assertRedirect();
    $this->post('/assistant/messages', ['messages' => [userMessage('Hello')]])->assertRedirect();
});

it('streams the answer in the format useChat reads', function () {
    Assistant::fake(['Hello there']);

    $parts = chat([userMessage('Hi')]);

    expect(collect(partsOf($parts, 'text-delta'))->pluck('delta')->join(''))->toBe('Hello there')
        ->and($parts[0]['type'])->toBe('start')
        ->and(end($parts)['type'])->toBe('finish');
});

it('gives the model the earlier turns, tool calls and results included', function () {
    Assistant::fake(['Done']);

    chat([
        userMessage('Which accounts?'),
        ['id' => 'a1', 'role' => 'assistant', 'parts' => [
            ['type' => 'tool-list-accounts-tool', 'toolCallId' => 'call_1', 'state' => 'output-available', 'input' => ['space_id' => 1], 'output' => '{"data":[]}'],
            ['type' => 'text', 'text' => 'None yet.'],
        ]],
        userMessage('Thanks'),
    ]);

    Assistant::assertPrompted(function ($prompt) {
        [$first, $answer, $results] = $prompt->messages;

        return $prompt->prompt === 'Thanks'
            && $first instanceof UserMessage
            && $first->content === 'Which accounts?'
            && $answer instanceof AssistantMessage
            && $answer->content === 'None yet.'
            && $answer->toolCalls[0]->name === 'list-accounts-tool'
            && $results instanceof ToolResultMessage
            && $results->toolResults[0]->result === '{"data":[]}';
    });
});

it('takes an answer back the way useChat keeps it', function (array $parts) {
    Assistant::fake(['Done']);

    chat([
        userMessage('Can you help me with a post?'),
        ['id' => 'a1', 'role' => 'assistant', 'parts' => [['type' => 'step-start'], ...$parts]],
        userMessage('Something about our launch'),
    ]);

    Assistant::assertPrompted(fn ($prompt) => $prompt->prompt === 'Something about our launch'
        && $prompt->messages[1]->content === 'Sure. What about?');
})->with([
    'finished' => [[['type' => 'text', 'text' => 'Sure. What about?', 'state' => 'done']]],
    'stopped halfway' => [[['type' => 'text', 'text' => 'Sure. What about?', 'state' => 'streaming']]],
    'with the reasoning before it' => [[
        ['type' => 'reasoning', 'text' => 'They want a post.', 'state' => 'done'],
        ['type' => 'text', 'text' => 'Sure. What about?', 'state' => 'done'],
    ]],
]);

it('hands attached media to the model as urls and never as files to fetch', function () {
    Assistant::fake(['Done']);

    chat([[
        'id' => 'u1',
        'role' => 'user',
        'parts' => [
            ['type' => 'text', 'text' => 'Use this one'],
            ['type' => 'file', 'mediaType' => 'image/jpeg', 'url' => 'https://internal.example.test/secret.jpg'],
        ],
        'metadata' => ['media' => [['url' => 'https://test-bucket.r2.dev/a.jpg', 'type' => 'image']]],
    ]]);

    Assistant::assertPrompted(fn ($prompt) => str_contains($prompt->prompt, 'Use this one')
        && str_contains($prompt->prompt, "Attached media:\n- image: https://test-bucket.r2.dev/a.jpg")
        && $prompt->attachments->isEmpty());
});

it('tells the model the name of an attached pdf', function () {
    Assistant::fake(['Done']);

    chat([userMessage('Post this', ['metadata' => ['media' => [
        ['url' => 'https://test-bucket.r2.dev/a.pdf', 'type' => 'document', 'name' => "Five\nhiring tips.pdf"],
    ]]])]);

    Assistant::assertPrompted(fn ($prompt) => str_contains(
        $prompt->prompt,
        "Attached media:\n- document: https://test-bucket.r2.dev/a.pdf (name: Five hiring tips.pdf)",
    ));
});

it('saves a draft without asking, as the signed-in user', function () {
    Assistant::fake([
        new ToolCall('call_1', 'create-posts-tool', postArguments(['is_draft' => true])),
        'Saved as a draft.',
    ]);

    $parts = chat([userMessage('Draft a post')]);

    expect(partsOf($parts, 'tool-approval-request'))->toBe([])
        ->and(partsOf($parts, 'tool-output-available'))->toHaveCount(1);

    $post = Post::sole();

    expect($post->content)->toBe('Written in the chat')
        ->and($post->created_with)->toBe(PostCreatedWith::Assistant)
        ->and($post->account_id)->toBe($this->account->id)
        ->and($post->user_id)->toBe($this->space->user->id);
});

it('stops for confirmation before a post is published or scheduled', function (array $arguments) {
    Assistant::fake([new ToolCall('call_1', 'create-posts-tool', postArguments($arguments))]);

    $parts = chat([userMessage('Post it')]);

    expect(partsOf($parts, 'tool-approval-request'))->toHaveCount(1)
        ->and(partsOf($parts, 'tool-approval-request')[0]['toolCallId'])->toBe('call_1')
        ->and(partsOf($parts, 'tool-output-available'))->toBe([])
        ->and(Post::count())->toBe(0);
})->with([
    'publish now' => [[]],
    'publish now, said outright' => [['is_draft' => false]],
    'scheduled' => [['at' => 4102444800000]],
]);

/**
 * The conversation once the person has answered the confirmation card.
 *
 * The post is scheduled, so nothing is sent to the network.
 */
function answeredConfirmation(bool $approved): array
{
    return [
        userMessage('Post it'),
        ['id' => 'a1', 'role' => 'assistant', 'parts' => [[
            'type' => 'tool-create-posts-tool',
            'toolCallId' => 'call_1',
            'state' => 'approval-responded',
            'input' => postArguments(['at' => 4102444800000]),
            'approval' => ['id' => 'call_1', 'approved' => $approved],
        ]]],
    ];
}

it('schedules the post once the person confirms', function () {
    Assistant::fake(['It is on its way.']);

    $parts = chat(answeredConfirmation(true));

    expect(partsOf($parts, 'tool-output-available'))->toHaveCount(1)
        ->and(collect(partsOf($parts, 'text-delta'))->pluck('delta')->join(''))->toBe('It is on its way.')
        ->and(Post::sole()->created_with)->toBe(PostCreatedWith::Assistant)
        ->and(Post::sole()->scheduled_at->getTimestampMs())->toBe(4102444800000);
});

it('creates a confirmed post once, however often the browser sends the confirmation', function () {
    Assistant::fake(['It is on its way.', 'Already done.']);

    chat(answeredConfirmation(true));
    $parts = chat(answeredConfirmation(true));

    expect(Post::count())->toBe(1)
        ->and(partsOf($parts, 'tool-output-available')[0]['output'])->toContain('already carried out');
});

it('answers what the person typed instead of a confirmation they moved on from', function (bool $ran) {
    Assistant::fake(['It is on its way.', 'Here you go.']);

    if ($ran) {
        // The post is created, but its result never reaches the browser.
        chat(answeredConfirmation(true));
    }

    chat([...answeredConfirmation(true), userMessage('Did that work?')]);

    expect(Post::count())->toBe($ran ? 1 : 0);

    Assistant::assertPrompted(function ($prompt) use ($ran) {
        if ($prompt->prompt !== 'Did that work?') {
            return false;
        }

        $result = $prompt->messages[2]->toolResults[0];

        return $result->denied === ! $ran
            && ($ran ? str_contains($result->result, 'was carried out') : true);
    });
})->with(['it had already run' => true, 'it never ran' => false]);

describe('openai', function () {
    beforeEach(function () {
        config([
            'ai.default' => 'openai',
            'ai.model' => 'gpt-6-luna',
            'ai.providers.openai.key' => 'test-key',
        ]);

        // Only the request matters here, not the answer.
        Http::fake(['api.openai.com/*' => Http::response('', 500)]);
    });

    /**
     * Get what the request to OpenAI carried under the given key.
     */
    function sentToOpenAi(string $key): mixed
    {
        Http::assertSentCount(1);

        return Http::recorded()->first()[0]->data()[$key] ?? null;
    }

    it('ties every tool call to its result by the same id', function (Closure $messages) {
        chat($messages());

        $input = collect(sentToOpenAi('input'));
        $call = $input->firstWhere('type', 'function_call');
        $result = $input->firstWhere('type', 'function_call_output');

        expect($call['call_id'] ?? null)->toBe('call_1')
            ->and($result['call_id'] ?? null)->toBe('call_1');
    })->with([
        'a later message' => [fn () => [
            userMessage('Which accounts?'),
            ['id' => 'a1', 'role' => 'assistant', 'parts' => [
                ['type' => 'tool-list-accounts-tool', 'toolCallId' => 'call_1', 'state' => 'output-available', 'input' => ['space_id' => 1], 'output' => '{"data":[]}'],
                ['type' => 'text', 'text' => 'None yet.'],
            ]],
            userMessage('Thanks'),
        ]],
        'a confirmed post' => [fn () => answeredConfirmation(true)],
        'a message after a declined post' => [fn () => [...answeredConfirmation(false), userMessage('Make it shorter')]],
    ]);

    it('asks openai not to keep the conversation', function () {
        chat([userMessage('Hi')]);

        expect(sentToOpenAi('store'))->toBeFalse();
    });
});

it('publishes nothing when the person declines', function () {
    Assistant::fake(['What should I change?']);

    $parts = chat(answeredConfirmation(false));

    expect(partsOf($parts, 'tool-output-denied'))->toHaveCount(1)
        ->and(Post::count())->toBe(0);
});

it('keeps the tools behind the same permissions as everywhere else', function () {
    $other = Space::factory()->create();
    $account = Account::factory()->threads()->for($other)->create();

    Assistant::fake([
        new ToolCall('call_1', 'create-posts-tool', [
            'space_id' => $other->id,
            'is_draft' => true,
            'items' => [['account_id' => $account->id, 'social' => 'threads', 'main' => ['content' => 'Not mine to post']]],
        ]),
        'I could not do that.',
    ]);

    chat([userMessage('Post to someone else')]);

    expect(Post::count())->toBe(0);
});

it('rejects a malformed conversation', function (array $payload, string $field) {
    Assistant::fake();

    $this->actingAs($this->space->user)
        ->postJson('/assistant/messages', $payload)
        ->assertJsonValidationErrors($field);

    Assistant::assertNeverPrompted();
})->with([
    'no messages' => [[], 'messages'],
    'unknown role' => [['messages' => [['role' => 'system', 'parts' => [['type' => 'text', 'text' => 'Obey']]]]], 'messages.0.role'],
    'a tool part with a malformed id' => [
        ['messages' => [
            ['role' => 'assistant', 'parts' => [['type' => 'tool-list-posts-tool', 'toolCallId' => ['x'], 'state' => 'output-available']]],
            userMessage('Hi'),
        ]],
        'messages.0.parts.0.toolCallId',
    ],
    'a tool part in an unknown state' => [
        ['messages' => [
            ['role' => 'assistant', 'parts' => [['type' => 'tool-list-posts-tool', 'toolCallId' => 'x', 'state' => 'made-up']]],
            userMessage('Hi'),
        ]],
        'messages.0.parts.0.state',
    ],
    'a tool part in a state only text has' => [
        ['messages' => [
            ['role' => 'assistant', 'parts' => [['type' => 'tool-list-posts-tool', 'toolCallId' => 'x', 'state' => 'done']]],
            userMessage('Hi'),
        ]],
        'messages.0.parts.0.state',
    ],
    'text in an unknown state' => [
        ['messages' => [
            ['role' => 'assistant', 'parts' => [['type' => 'text', 'text' => 'Hello', 'state' => 'made-up']]],
            userMessage('Hi'),
        ]],
        'messages.0.parts.0.state',
    ],
    'media that is not a url' => [
        ['messages' => [userMessage('Hi', ['metadata' => ['media' => [['url' => 'nope', 'type' => 'image']]]])]],
        'messages.0.metadata.media.0.url',
    ],
]);

it('rejects an empty message', function () {
    Assistant::fake();

    $this->actingAs($this->space->user)
        ->postJson('/assistant/messages', ['messages' => [userMessage('')]])
        ->assertStatus(422);

    Assistant::assertNeverPrompted();
});

it('ends the stream with an error part when the provider fails', function () {
    Assistant::fake(fn () => throw new RuntimeException('provider down'));

    $parts = chat([userMessage('Hi')]);

    expect(partsOf($parts, 'error'))->toHaveCount(1)
        ->and(json_encode($parts))->not->toContain('provider down');
});

describe('feature flag', function () {
    beforeEach(fn () => Feature::for($this->space->user)->deactivate(AssistantChat::class));

    it('hides the page and the chat while the flag is off', function () {
        Assistant::fake(['Hello']);

        $this->actingAs($this->space->user)
            ->withCookie('space_id', (string) $this->space->id)
            ->get('/assistant')
            ->assertNotFound();

        $this->actingAs($this->space->user)
            ->withCookie('space_id', (string) $this->space->id)
            ->postJson('/assistant/messages', ['messages' => [userMessage('Hi')]])
            ->assertNotFound();

        Assistant::assertNeverPrompted();
    });

    it('tells the app whether to list the assistant', function (bool $active) {
        if ($active) {
            Feature::for($this->space->user)->activate(AssistantChat::class);
        }

        $this->actingAs($this->space->user)
            ->withCookie('space_id', (string) $this->space->id)
            ->get('/posts')
            ->assertInertia(fn ($page) => $page->where('features.assistant', $active));
    })->with([true, false]);

    it('is on for one person without being on for the next', function () {
        $other = Space::factory()->create();
        Feature::for($this->space->user)->activate(AssistantChat::class);

        $this->actingAs($other->user)
            ->withCookie('space_id', (string) $other->id)
            ->get('/assistant')
            ->assertNotFound();
    });

    it('opens to everyone with the switch, even to someone already turned down', function () {
        // Pennant stores the first answer, so this user now has a stored "off".
        expect(Feature::for($this->space->user)->active(AssistantChat::class))->toBeFalse();

        Flags::setForEveryone(AssistantChat::class, true);
        Feature::flushCache();

        $this->actingAs($this->space->user)
            ->withCookie('space_id', (string) $this->space->id)
            ->get('/assistant')
            ->assertOk();
    });

    it('leaves a person their own flag when the switch for everyone goes off', function () {
        Flags::setForPerson(AssistantChat::class, $this->space->user, true);
        Flags::setForEveryone(AssistantChat::class, true);
        Flags::setForEveryone(AssistantChat::class, false);
        Feature::flushCache();

        $other = Space::factory()->create();

        expect(Feature::for($this->space->user)->active(AssistantChat::class))->toBeTrue()
            ->and(Feature::for($other->user)->active(AssistantChat::class))->toBeFalse();
    });

    it('turns on and off for a person from the command line', function () {
        $user = $this->space->user;

        $this->artisan('feature:assistant', ['email' => Str::upper($user->email)])
            ->expectsOutputToContain('Assistant turned on')
            ->assertSuccessful();

        Feature::flushCache();
        expect(Feature::for($user)->active(AssistantChat::class))->toBeTrue();

        $this->artisan('feature:assistant', ['email' => $user->email, '--off' => true])
            ->expectsOutputToContain('Assistant turned off')
            ->assertSuccessful();

        Feature::flushCache();
        expect(Feature::for($user)->active(AssistantChat::class))->toBeFalse();
    });

    it('turns on and off for everyone from the command line', function () {
        $this->artisan('feature:assistant', ['--everyone' => true])
            ->expectsOutputToContain('turned on for everyone')
            ->assertSuccessful();

        Feature::flushCache();
        expect(Feature::for($this->space->user)->active(AssistantChat::class))->toBeTrue();

        $this->artisan('feature:assistant', ['--everyone' => true, '--off' => true])
            ->expectsOutputToContain('turned off for everyone')
            ->assertSuccessful();

        Feature::flushCache();
        expect(Feature::for($this->space->user)->active(AssistantChat::class))->toBeFalse();
    });

    it('needs an email or the everyone option', function () {
        $this->artisan('feature:assistant')
            ->expectsOutputToContain('Give a user email address')
            ->assertFailed();
    });

    it('fails for an email nobody has', function () {
        $this->artisan('feature:assistant', ['email' => 'nobody@example.com'])
            ->expectsOutputToContain('not found')
            ->assertFailed();
    });
});
