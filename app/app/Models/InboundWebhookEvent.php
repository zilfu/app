<?php

namespace App\Models;

use App\Enums\InboundWebhookEventKind;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\MassPrunable;
use Illuminate\Database\Eloquent\Model;

/**
 * A record of each comment webhook, so a broken subscription is noticed. Rows
 * are deleted after 30 days.
 */
class InboundWebhookEvent extends Model
{
    /** @use HasFactory<\Database\Factories\InboundWebhookEventFactory> */
    use HasFactory;

    use MassPrunable;

    public const null UPDATED_AT = null;

    protected $guarded = [];

    protected function casts(): array
    {
        return [
            'kind' => InboundWebhookEventKind::class,
            'payload' => 'array',
        ];
    }

    /**
     * Record an event. Failures are reported but never thrown, so they can't
     * stop a webhook.
     *
     * @param  array<string, mixed>|null  $payload
     */
    public static function record(string $platform, InboundWebhookEventKind $kind, ?array $payload = null, int $eventsCount = 0): void
    {
        rescue(fn () => self::query()->create([
            'platform' => $platform,
            'kind' => $kind,
            'events_count' => $eventsCount,
            'payload' => $payload,
        ]));
    }

    public function prunable(): Builder
    {
        return static::query()->where('created_at', '<', now()->subDays(30));
    }
}
