<?php

namespace App\Http\Controllers\Web;

use App\Ai\Agents\Assistant;
use App\Ai\Tools\CreatePostsWithConfirmation;
use App\Http\Controllers\Controller;
use App\Http\Requests\Assistant\SendAssistantMessageRequest;
use App\Http\Resources\AccountResource;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Laravel\Ai\Messages\AssistantMessage;
use Laravel\Ai\Messages\Message;
use Laravel\Ai\Messages\ToolResultMessage;
use Laravel\Ai\Responses\StreamableAgentResponse;
use Laravel\Ai\Vercel\Chat;
use Laravel\Ai\Vercel\Vercel;

class AssistantController extends Controller
{
    /**
     * The page opens without an API key too, and says the assistant isn't set
     * up.
     */
    public function show(Request $request): Response
    {
        $space = $request->attributes->get('space');

        return Inertia::render('assistant', [
            'enabled' => Assistant::enabled(),
            // Names the accounts of a post waiting for confirmation.
            'accounts' => AccountResource::collection($space?->accounts()->get() ?? []),
            'timezone' => $space?->timezone ?? 'UTC',
            // Shows when a post is headed for another space.
            'space_id' => $space?->id,
        ]);
    }

    /**
     * Stream the answer to the newest message of a `useChat` conversation.
     *
     * That is either a new message or the answer to a post waiting for
     * confirmation, which the SDK then runs or drops.
     */
    public function store(SendAssistantMessageRequest $request): StreamableAgentResponse
    {
        abort_unless(Assistant::enabled(), 503, 'The assistant is not set up on this server.');

        $messages = array_map($this->prepare(...), $request->input('messages'));

        $chat = Vercel::chat($this->settleUnanswered($messages, $request->user()->id));

        abort_if($chat->decisions() === null && blank($chat->message()?->content), 422, 'Write a message first.');

        return (new Assistant($request->user(), $request->attributes->get('space')))
            ->withMessages($this->history($chat))
            ->stream($chat)
            ->usingProtocol($chat->protocol());
    }

    /**
     * Get the earlier messages, with every tool call tied to its result.
     *
     * OpenAI needs a second id for that, which `useChat` drops, so the
     * remaining id takes its place.
     *
     * @return list<Message>
     */
    private function history(Chat $chat): array
    {
        $messages = $chat->history();

        foreach ($messages as $message) {
            $items = match (true) {
                $message instanceof AssistantMessage => $message->toolCalls,
                $message instanceof ToolResultMessage => $message->toolResults,
                default => [],
            };

            foreach ($items as $item) {
                $item->resultId ??= $item->id;
            }
        }

        return $messages;
    }

    /**
     * Close every confirmation the person has moved on from.
     *
     * The SDK would otherwise answer it instead of the new message. A call that
     * already ran is reported as done, any other as never run.
     *
     * @param  list<array<string, mixed>>  $messages
     * @return list<array<string, mixed>>
     */
    private function settleUnanswered(array $messages, int $userId): array
    {
        if (($messages[array_key_last($messages)]['role'] ?? null) !== 'user') {
            return $messages;
        }

        foreach ($messages as &$message) {
            foreach ($message['parts'] as &$part) {
                if (! in_array($part['state'] ?? null, ['approval-requested', 'approval-responded'], true)) {
                    continue;
                }

                unset($part['approval']);

                $ran = isset($part['toolCallId'])
                    && Cache::has(CreatePostsWithConfirmation::ranKey($userId, $part['toolCallId']));

                $part['state'] = $ran ? 'output-available' : 'output-denied';

                if ($ran) {
                    $part['output'] = 'This was carried out, but the result did not reach the person. Look the posts up to see it.';
                }
            }
        }

        return $messages;
    }

    /**
     * Keep only what the model may receive: text and tool parts.
     *
     * The SDK would fetch any URL in a file part, so an attachment is passed on
     * as text.
     *
     * @param  array<string, mixed>  $message
     * @return array<string, mixed>
     */
    private function prepare(array $message): array
    {
        $parts = array_values(array_filter(
            $message['parts'] ?? [],
            fn (array $part): bool => $part['type'] === 'text' || str_starts_with($part['type'], 'tool-'),
        ));

        $media = $message['role'] === 'user' ? ($message['metadata']['media'] ?? []) : [];

        if ($media !== []) {
            $lines = array_map(function (array $item): string {
                $name = Str::squish($item['name'] ?? '');

                return "- {$item['type']}: {$item['url']}".($name !== '' ? " (name: {$name})" : '');
            }, $media);

            $parts[] = ['type' => 'text', 'text' => "Attached media:\n".implode("\n", $lines)];
        }

        return ['id' => $message['id'] ?? null, 'role' => $message['role'], 'parts' => $parts];
    }
}
