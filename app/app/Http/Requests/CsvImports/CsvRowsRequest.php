<?php

namespace App\Http\Requests\CsvImports;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Checks only the shape of the rows. CsvRowChecker checks the posts, one row at
 * a time, so one bad row doesn't refuse the whole file.
 */
class CsvRowsRequest extends FormRequest
{
    public const MAX_ROWS = 1000;

    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'file_name' => ['nullable', 'string', 'max:255'],
            'rows' => ['required', 'array', 'list', 'max:'.self::MAX_ROWS],
            'rows.*' => ['array'],
            'rows.*.line' => ['required', 'integer', 'min:1'],
            'rows.*.at' => ['nullable', 'integer', 'min:0', 'max:4102444800000'],
            'rows.*.is_draft' => ['boolean'],
            'rows.*.items' => ['required', 'array', 'list', 'max:100'],
            'rows.*.items.*' => ['array'],
            'rows.*.comment' => ['nullable', 'array'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'rows.required' => 'There are no posts to import.',
            'rows.max' => 'You can import up to '.self::MAX_ROWS.' posts at a time.',
        ];
    }

    /**
     * @return array<int, array{line: int, at: int|null, is_draft: bool, items: array<int, array<string, mixed>>, comment: array<string, mixed>|null}>
     */
    public function rows(): array
    {
        return array_map(fn (array $row): array => [
            'line' => (int) $row['line'],
            'at' => isset($row['at']) ? (int) $row['at'] : null,
            'is_draft' => (bool) ($row['is_draft'] ?? false),
            'items' => $row['items'],
            'comment' => $row['comment'] ?? null,
        ], $this->validated('rows'));
    }
}
