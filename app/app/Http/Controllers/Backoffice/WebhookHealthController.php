<?php

namespace App\Http\Controllers\Backoffice;

use App\Enums\InboundWebhookEventKind;
use App\Http\Controllers\Controller;
use App\Http\Requests\Backoffice\IndexWebhookEventRequest;
use App\Http\Resources\BackofficeWebhookEventResource;
use App\Models\InboundWebhookEvent;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Carbon;
use Inertia\Response;

class WebhookHealthController extends Controller
{
    public function index(IndexWebhookEventRequest $request): Response
    {
        $platform = $request->validated('platform') ?? '';
        $kind = $request->validated('kind') ?? '';

        // Leaves out the kind tab, so each tab's count follows the platform
        // filter.
        $filtered = fn (): Builder => InboundWebhookEvent::query()
            ->when($platform !== '', fn (Builder $query) => $query->where('platform', $platform));

        $counts = $filtered()
            ->toBase()
            ->selectRaw('kind, COUNT(*) as total')
            ->groupBy('kind')
            ->pluck('total', 'kind')
            ->map(fn (mixed $total): int => (int) $total);

        return inertia('backoffice/webhooks', [
            'platforms' => collect(IndexWebhookEventRequest::PLATFORMS)
                ->map(fn (string $platform) => $this->platformHealth($platform))
                ->values(),
            'events' => BackofficeWebhookEventResource::collection(
                $filtered()
                    ->when($kind !== '', fn (Builder $query) => $query->where('kind', $kind))
                    ->latest('id')
                    ->paginate(25)
                    ->withQueryString(),
            ),
            'counts' => [
                'all' => $counts->sum(),
                ...collect(InboundWebhookEventKind::cases())
                    ->mapWithKeys(fn (InboundWebhookEventKind $kind) => [$kind->value => $counts->get($kind->value, 0)])
                    ->all(),
            ],
            'filters' => ['platform' => $platform, 'kind' => $kind],
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function platformHealth(string $platform): array
    {
        $events = fn (InboundWebhookEventKind $kind): Builder => InboundWebhookEvent::query()
            ->where('platform', $platform)
            ->where('kind', $kind);

        $lastReceivedAt = $events(InboundWebhookEventKind::Received)->max('created_at');
        $lastReceivedAt = $lastReceivedAt ? Carbon::parse($lastReceivedAt) : null;

        $syncCaught7d = (int) $events(InboundWebhookEventKind::SyncCaught)
            ->where('created_at', '>=', now()->subDays(7))
            ->sum('events_count');

        return [
            'platform' => $platform,
            'status' => $this->status($lastReceivedAt, $syncCaught7d),
            'last_received_at' => $lastReceivedAt?->toIso8601String(),
            'received_24h' => $events(InboundWebhookEventKind::Received)
                ->where('created_at', '>=', now()->subDay())
                ->count(),
            'received_7d' => $events(InboundWebhookEventKind::Received)
                ->where('created_at', '>=', now()->subDays(7))
                ->count(),
            'invalid_signature_7d' => $events(InboundWebhookEventKind::InvalidSignature)
                ->where('created_at', '>=', now()->subDays(7))
                ->count(),
            'sync_caught_7d' => $syncCaught7d,
        ];
    }

    /**
     * `sync_caught` proves a missed delivery, so it always wins. A platform
     * that never sent anything is `unknown`.
     */
    private function status(?Carbon $lastReceivedAt, int $syncCaught7d): string
    {
        return match (true) {
            $syncCaught7d > 0 => 'missing',
            $lastReceivedAt === null => 'unknown',
            $lastReceivedAt->lt(now()->subHours(72)) => 'dead',
            $lastReceivedAt->lt(now()->subHours(24)) => 'warn',
            default => 'ok',
        };
    }
}
