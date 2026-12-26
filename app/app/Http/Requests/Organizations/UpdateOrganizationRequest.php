<?php

namespace App\Http\Requests\Organizations;

use Illuminate\Foundation\Http\FormRequest;

/**
 * The organization and its brand, which are stored apart but edited in one
 * form.
 */
class UpdateOrganizationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * The name is required, because reports and the sidebar fall back to it.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:120'],
            'timezone' => ['sometimes', 'required', 'string', 'timezone:all'],
            'accent' => ['sometimes', 'nullable', 'string', 'regex:/^#[0-9a-fA-F]{6}$/'],
            'footer' => ['sometimes', 'nullable', 'string', 'max:200'],
            'hide_zilfu' => ['sometimes', 'boolean'],
            'weekly_digest_enabled' => ['sometimes', 'boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'timezone.timezone' => 'Choose a valid timezone.',
            'accent.regex' => 'The accent must be a hex colour such as #4f46e5.',
        ];
    }

    /**
     * Get only the brand fields that were sent, so the others are kept.
     *
     * The logo has its own endpoint, because a form that accepts its path could
     * point to another organization's file.
     *
     * @return array<string, mixed>
     */
    public function branding(): array
    {
        return $this->safe()->only(['accent', 'footer', 'hide_zilfu']);
    }
}
