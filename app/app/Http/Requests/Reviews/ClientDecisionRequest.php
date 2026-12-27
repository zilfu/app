<?php

namespace App\Http\Requests\Reviews;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

/**
 * A decision made through an approval link. The controller checks the link.
 */
class ClientDecisionRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:100'],
            'version' => ['required', 'string'],
            'comment' => [$this->routeIs('approve.request-changes') ? 'required' : 'exclude', 'string', 'max:5000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.required' => 'Enter your name first.',
            'comment.required' => 'Write what should change.',
        ];
    }
}
