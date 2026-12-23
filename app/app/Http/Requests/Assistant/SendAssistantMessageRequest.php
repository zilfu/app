<?php

namespace App\Http\Requests\Assistant;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/**
 * A `useChat` request: the whole conversation as UI messages, newest last.
 */
class SendAssistantMessageRequest extends FormRequest
{
    /**
     * Every state `useChat` gives a tool part.
     */
    private const TOOL_STATES = [
        'input-streaming',
        'input-available',
        'approval-requested',
        'approval-responded',
        'output-available',
        'output-error',
        'output-denied',
    ];

    /**
     * Every state it gives written text, the answer or the model's reasoning.
     */
    private const TEXT_STATES = ['streaming', 'done'];

    public function rules(): array
    {
        return [
            // Nothing is stored, so the conversation arrives with every
            // message and its length is the cost of the request.
            'messages' => ['required', 'array', 'max:100'],
            'messages.*.id' => ['nullable', 'string', 'max:100'],
            'messages.*.role' => ['required', Rule::in(['user', 'assistant'])],
            'messages.*.parts' => ['present', 'array', 'max:100'],
            'messages.*.parts.*.type' => ['required', 'string', 'max:100'],
            'messages.*.parts.*.text' => ['nullable', 'string', 'max:20000'],
            // The SDK builds tool calls straight from these, so a part that is
            // the wrong shape has to stop here rather than fail inside it.
            'messages.*.parts.*.toolCallId' => ['nullable', 'string', 'max:200'],
            'messages.*.parts.*.state' => Rule::forEach(fn (mixed $state, string $attribute, array $data): array => [
                'nullable',
                Rule::in($this->isToolPart($attribute, $data) ? self::TOOL_STATES : self::TEXT_STATES),
            ]),
            'messages.*.parts.*.input' => ['nullable', 'array'],
            'messages.*.parts.*.approval' => ['nullable', 'array'],
            'messages.*.parts.*.approval.approved' => ['nullable', 'boolean'],
            // Only the shape is checked here. Whether a URL is a file the
            // person uploaded is decided where it matters, by the post rules,
            // when a tool attaches it to a post.
            'messages.*.metadata.media' => ['array', 'max:10'],
            'messages.*.metadata.media.*.url' => ['required', 'url', 'max:2048'],
            'messages.*.metadata.media.*.type' => ['required', Rule::in(['image', 'video'])],
        ];
    }

    /**
     * Whether the state under validation belongs to a tool part.
     *
     * @param  array<string, mixed>  $data
     */
    private function isToolPart(string $attribute, array $data): bool
    {
        $type = $data[Str::replaceLast('.state', '.type', $attribute)] ?? null;

        return is_string($type) && str_starts_with($type, 'tool-');
    }
}
