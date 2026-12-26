<?php

namespace App\Http\Requests\Analytics;

use Illuminate\Foundation\Http\FormRequest;

/**
 * The reporting window. AnalyticsRange applies the defaults and limits, so this
 * only refuses invalid dates.
 */
class AnalyticsReportRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'from' => ['sometimes', 'date'],
            'to' => ['sometimes', 'date'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'from.date' => 'The from parameter must be a date, for example 2026-07-01.',
            'to.date' => 'The to parameter must be a date, for example 2026-07-31.',
        ];
    }
}
