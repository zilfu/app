<?php

namespace Database\Factories;

use App\Enums\CsvImportRowStatus;
use App\Models\CsvImport;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\CsvImportRow>
 */
class CsvImportRowFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'csv_import_id' => CsvImport::factory(),
            'line' => 2,
            'status' => CsvImportRowStatus::Pending,
            'payload' => ['at' => null, 'is_draft' => true, 'items' => []],
        ];
    }
}
