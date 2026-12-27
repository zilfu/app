<?php

namespace App\Models;

use App\Enums\CsvImportRowStatus;
use App\Jobs\ImportCsvRow;
use App\Services\Posts\PostReviewService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\MassPrunable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * A CSV file of posts that someone uploaded.
 *
 * Its rows are imported one after the other, so a large file doesn't keep the
 * queue from everyone else.
 */
class CsvImport extends Model
{
    /** @use HasFactory<\Database\Factories\CsvImportFactory> */
    use HasFactory, MassPrunable;

    private const KEEP_DAYS = 30;

    protected $fillable = [
        'space_id',
        'user_id',
        'file_name',
        'finished_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'finished_at' => 'datetime',
        ];
    }

    public function space(): BelongsTo
    {
        return $this->belongsTo(Space::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function rows(): HasMany
    {
        return $this->hasMany(CsvImportRow::class);
    }

    /**
     * The posts are kept.
     */
    public function prunable(): Builder
    {
        return static::query()->where('created_at', '<', now()->subDays(self::KEEP_DAYS));
    }

    /**
     * Queue the next row, or finish the import after the last one.
     *
     * The posts that go out first are imported first.
     */
    public function importNext(): void
    {
        $next = $this->rows()
            ->where('status', CsvImportRowStatus::Pending)
            ->orderByRaw('scheduled_at is null')
            ->orderBy('scheduled_at')
            ->orderBy('id')
            ->first();

        if ($next !== null) {
            ImportCsvRow::dispatch($next);

            return;
        }

        $this->finish();
    }

    private function finish(): void
    {
        $finished = static::query()
            ->whereKey($this->getKey())
            ->whereNull('finished_at')
            ->update(['finished_at' => now()]);

        if ($finished === 0) {
            return;
        }

        // One email for the whole file.
        $reviews = PostReview::query()
            ->whereIn('post_id', $this->postIds())
            ->whereNull('decision')
            ->get();

        app(PostReviewService::class)->notifyApprovers($reviews);
    }

    /**
     * @return list<int>
     */
    public function postIds(): array
    {
        return $this->rows()->whereNotNull('post_ids')->pluck('post_ids')->flatten()->values()->all();
    }
}
