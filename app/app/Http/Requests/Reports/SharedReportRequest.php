<?php

namespace App\Http\Requests\Reports;

use App\Enums\ReportRangeMode;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SharedReportRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Only the shape of `account_ids` is checked.
     * SharedReport::selectAccounts() ignores ids that aren't in the space.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'title' => ['sometimes', 'nullable', 'string', 'max:120'],
            'account_ids' => ['sometimes', 'nullable', 'array'],
            'account_ids.*' => ['integer'],
            'range_mode' => ['required', Rule::enum(ReportRangeMode::class)],
            'rolling_days' => ['required_if:range_mode,rolling', 'nullable', 'integer', 'min:1', 'max:365'],
            'starts_on' => ['required_if:range_mode,fixed', 'nullable', 'date'],
            'ends_on' => ['required_if:range_mode,fixed', 'nullable', 'date', 'after_or_equal:starts_on'],
        ];
    }

    /**
     * Clear the dates of the range mode that wasn't chosen, so they don't come
     * back later.
     *
     * @return array<string, mixed>
     */
    public function payload(): array
    {
        $data = $this->safe()->all();
        $rolling = ReportRangeMode::from($data['range_mode']) === ReportRangeMode::Rolling;

        return [
            ...$data,
            'account_ids' => ($data['account_ids'] ?? []) === [] ? null : array_values($data['account_ids']),
            'rolling_days' => $rolling ? ($data['rolling_days'] ?? 30) : null,
            'starts_on' => $rolling ? null : ($data['starts_on'] ?? null),
            'ends_on' => $rolling ? null : ($data['ends_on'] ?? null),
        ];
    }
}
