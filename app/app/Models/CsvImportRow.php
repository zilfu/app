<?php

namespace App\Models;

use App\Enums\CsvImportRowStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * One post of a CSV file, which can go to several accounts.
 *
 * @property array{at?: int|null, is_draft?: bool, items: array<int, array<string, mixed>>, comment?: array<string, mixed>|null} $payload
 */
class CsvImportRow extends Model
{
    /** @use HasFactory<\Database\Factories\CsvImportRowFactory> */
    use HasFactory;

    protected $fillable = [
        'csv_import_id',
        'line',
        'status',
        'scheduled_at',
        'payload',
        'post_ids',
        'message',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => CsvImportRowStatus::class,
            'scheduled_at' => 'datetime',
            'payload' => 'array',
            'post_ids' => 'array',
        ];
    }

    public function csvImport(): BelongsTo
    {
        return $this->belongsTo(CsvImport::class);
    }

    /**
     * Only a waiting row can fail. The queue may run a job twice, and the second
     * one finds that its post exists already.
     */
    public function fail(string $message): void
    {
        static::query()
            ->whereKey($this->getKey())
            ->where('status', CsvImportRowStatus::Pending)
            ->update(['status' => CsvImportRowStatus::Failed, 'message' => $message]);
    }
}
