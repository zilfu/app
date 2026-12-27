<?php

namespace App\Http\Requests\Assistant;

use App\Enums\MediaType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/**
 * A `useChat` request: the whole conversation, newest message last.
 */
class SendAssistantMessageRequest extends FormRequest
{
    /**
     * The states `useChat` gives a tool part.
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
     * The states `useChat` gives a text or reasoning part.
     */
    private const TEXT_STATES = ['streaming', 'done'];

    public function rules(): array
    {
        return [
            // The browser sends the whole conversation, so limit its length.
            'messages' => ['required', 'array', 'max:100'],
            'messages.*.id' => ['nullable', 'string', 'max:100'],
            'messages.*.role' => ['required', Rule::in(['user', 'assistant'])],
            'messages.*.parts' => ['present', 'array', 'max:100'],
            'messages.*.parts.*.type' => ['required', 'string', 'max:100'],
            'messages.*.parts.*.text' => ['nullable', 'string', 'max:20000'],
            // The SDK builds tool calls straight from these, so refuse a wrong
            // shape here.
            'messages.*.parts.*.toolCallId' => ['nullable', 'string', 'max:200'],
            'messages.*.parts.*.state' => Rule::forEach(fn (mixed $state, string $attribute, array $data): array => [
                'nullable',
                Rule::in($this->isToolPart($attribute, $data) ? self::TOOL_STATES : self::TEXT_STATES),
            ]),
            'messages.*.parts.*.input' => ['nullable', 'array'],
            'messages.*.parts.*.approval' => ['nullable', 'array'],
            'messages.*.parts.*.approval.approved' => ['nullable', 'boolean'],
            // Only the shape is checked. The post rules check the URL when a
            // tool uses it.
            'messages.*.metadata.media' => ['array', 'max:10'],
            'messages.*.metadata.media.*.url' => ['required', 'url', 'max:2048'],
            'messages.*.metadata.media.*.type' => ['required', Rule::enum(MediaType::class)],
            'messages.*.metadata.media.*.name' => ['nullable', 'string', 'max:255'],
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private function isToolPart(string $attribute, array $data): bool
    {
        $type = $data[Str::replaceLast('.state', '.type', $attribute)] ?? null;

        return is_string($type) && str_starts_with($type, 'tool-');
    }
}
