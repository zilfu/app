<?php

namespace App\Http\Requests\Backoffice;

use App\Enums\InboundWebhookEventKind;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class IndexWebhookEventRequest extends FormRequest
{
    /** The platforms that send comment webhooks. */
    public const PLATFORMS = ['threads', 'instagram', 'facebook'];

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'platform' => ['nullable', 'string', Rule::in(self::PLATFORMS)],
            'kind' => ['nullable', 'string', Rule::enum(InboundWebhookEventKind::class)],
        ];
    }

    public function messages(): array
    {
        return [
            'platform.in' => 'Choose a valid platform.',
            'kind.enum' => 'Choose a valid kind of event.',
        ];
    }
}
