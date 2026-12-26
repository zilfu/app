<?php

namespace App\Models;

use App\Enums\ReportRangeMode;
use App\Services\Analytics\AnalyticsRange;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

/**
 * An analytics report that clients open with a secret link, without an account.
 *
 * It shows the same numbers as the app.
 */
class SharedReport extends Model
{
    /** @use HasFactory<\Database\Factories\SharedReportFactory> */
    use HasFactory;

    /**
     * The length of the link's token.
     *
     * The link is the only credential, so it is random rather than derived from
     * anything.
     */
    private const TOKEN_LENGTH = 26;

    protected $fillable = [
        'space_id',
        'token',
        'title',
        'account_ids',
        'range_mode',
        'rolling_days',
        'starts_on',
        'ends_on',
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'account_ids' => 'array',
            'range_mode' => ReportRangeMode::class,
            'starts_on' => 'date',
            'ends_on' => 'date',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (self $report): void {
            $report->token ??= self::freshToken();
        });
    }

    public static function freshToken(): string
    {
        return Str::lower(Str::random(self::TOKEN_LENGTH));
    }

    public function space(): BelongsTo
    {
        return $this->belongsTo(Space::class);
    }

    /**
     * Get the dates this report covers, in the organization's timezone.
     *
     * A rolling report moves along with today.
     *
     * @return array{0: Carbon, 1: Carbon}
     */
    public function range(): array
    {
        $timezone = $this->space->timezone ?? 'UTC';

        if ($this->range_mode === ReportRangeMode::Rolling) {
            $days = max(1, (int) ($this->rolling_days ?? 30));
            $end = now($timezone)->startOfDay();

            return AnalyticsRange::parse(
                $end->copy()->subDays($days - 1)->toDateString(),
                $end->toDateString(),
                $timezone,
            );
        }

        return AnalyticsRange::parse(
            $this->starts_on?->toDateString(),
            $this->ends_on?->toDateString(),
            $timezone,
        );
    }

    /**
     * Get the accounts this report covers, in the space's order.
     *
     * `account_ids` only filters the space's own accounts, so ids that are gone
     * or foreign are ignored.
     *
     * @param  Collection<int, Account>  $reportable
     * @return Collection<int, Account>
     */
    public function selectAccounts(Collection $reportable): Collection
    {
        $ids = $this->account_ids;

        if ($ids === null || $ids === []) {
            return $reportable->values();
        }

        return $reportable->filter(fn (Account $account): bool => in_array($account->id, $ids, true))->values();
    }

    public function url(): string
    {
        return route('reports.public', $this->token);
    }

    /**
     * Count a view without changing `updated_at`, which orders the agency's
     * list.
     */
    public function recordView(): void
    {
        $this->newQuery()
            ->whereKey($this->getKey())
            ->update(['view_count' => $this->view_count + 1]);
    }
}
