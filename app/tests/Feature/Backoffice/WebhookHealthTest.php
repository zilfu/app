<?php

use App\Enums\InboundWebhookEventKind;
use App\Models\InboundWebhookEvent;
use App\Models\User;

test('admin sees per-platform webhook health and recent events', function () {
    $admin = User::factory()->admin()->create();

    InboundWebhookEvent::factory()->create([
        'platform' => 'threads',
        'kind' => InboundWebhookEventKind::Received,
        'events_count' => 2,
        'created_at' => now()->subMinutes(10),
    ]);
    InboundWebhookEvent::factory()->create([
        'platform' => 'instagram',
        'kind' => InboundWebhookEventKind::SyncCaught,
        'events_count' => 3,
        'created_at' => now()->subHour(),
    ]);

    $this->actingAs($admin)
        ->get('/backoffice/webhooks')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('backoffice/webhooks')
            ->has('platforms', 3)
            ->where('platforms.0.platform', 'threads')
            ->where('platforms.0.status', 'ok')
            ->where('platforms.0.received_24h', 1)
            ->where('platforms.1.platform', 'instagram')
            ->where('platforms.1.status', 'missing')
            ->where('platforms.1.sync_caught_7d', 3)
            ->where('platforms.2.platform', 'facebook')
            ->where('platforms.2.status', 'unknown')
            ->has('events.data', 2)
            ->where('counts', [
                'all' => 2,
                'received' => 1,
                'invalid_signature' => 0,
                'verification' => 0,
                'sync_caught' => 1,
            ]));
});

test('events are filtered by platform and kind', function () {
    $admin = User::factory()->admin()->create();

    InboundWebhookEvent::factory()->create(['platform' => 'threads', 'kind' => InboundWebhookEventKind::Received]);
    $rejected = InboundWebhookEvent::factory()->create(['platform' => 'threads', 'kind' => InboundWebhookEventKind::InvalidSignature]);
    InboundWebhookEvent::factory()->create(['platform' => 'facebook', 'kind' => InboundWebhookEventKind::InvalidSignature]);

    $this->actingAs($admin)
        ->get('/backoffice/webhooks?platform=threads&kind=invalid_signature')
        ->assertInertia(fn ($page) => $page
            ->has('events.data', 1)
            ->where('events.data.0.id', $rejected->id)
            // The counts follow the platform, not the kind.
            ->where('counts.all', 2)
            ->where('counts.received', 1)
            ->where('counts.invalid_signature', 1)
            ->where('filters', ['platform' => 'threads', 'kind' => 'invalid_signature']));
});

test('unknown filters are rejected', function (string $query) {
    $this->actingAs(User::factory()->admin()->create())
        ->get("/backoffice/webhooks?{$query}")
        ->assertRedirect();
})->with(['platform=myspace', 'kind=lost']);

test('older events are on the next page', function () {
    $admin = User::factory()->admin()->create();
    $oldest = InboundWebhookEvent::factory()->create();
    InboundWebhookEvent::factory()->count(25)->create();

    $this->actingAs($admin)
        ->get('/backoffice/webhooks?page=2')
        ->assertInertia(fn ($page) => $page
            ->has('events.data', 1)
            ->where('events.data.0.id', $oldest->id)
            ->where('events.meta.last_page', 2));
});

test('bad signatures of the last seven days are counted', function () {
    $admin = User::factory()->admin()->create();
    $attributes = ['platform' => 'threads', 'kind' => InboundWebhookEventKind::InvalidSignature];

    InboundWebhookEvent::factory()->create([...$attributes, 'created_at' => now()->subDays(6)]);
    InboundWebhookEvent::factory()->create([...$attributes, 'created_at' => now()->subDays(8)]);

    $this->actingAs($admin)
        ->get('/backoffice/webhooks')
        ->assertInertia(fn ($page) => $page->where('platforms.0.invalid_signature_7d', 1));
});

test('a stale platform is flagged before it goes dead', function () {
    $admin = User::factory()->admin()->create();

    InboundWebhookEvent::factory()->create([
        'platform' => 'threads',
        'kind' => InboundWebhookEventKind::Received,
        'created_at' => now()->subHours(30),
    ]);

    $this->actingAs($admin)
        ->get('/backoffice/webhooks')
        ->assertInertia(fn ($page) => $page->where('platforms.0.status', 'warn'));
});

test('a platform that has been silent for three days is down', function () {
    $admin = User::factory()->admin()->create();

    InboundWebhookEvent::factory()->create([
        'platform' => 'threads',
        'kind' => InboundWebhookEventKind::Received,
        'created_at' => now()->subHours(73),
    ]);

    $this->actingAs($admin)
        ->get('/backoffice/webhooks')
        ->assertInertia(fn ($page) => $page->where('platforms.0.status', 'dead'));
});

test('non-admin cannot access webhook health', function () {
    $this->actingAs(User::factory()->create())
        ->get('/backoffice/webhooks')
        ->assertForbidden();
});

test('events older than thirty days are prunable', function () {
    $old = InboundWebhookEvent::factory()->create(['created_at' => now()->subDays(31)]);
    $recent = InboundWebhookEvent::factory()->create(['created_at' => now()->subDays(29)]);

    $this->artisan('model:prune', ['--model' => InboundWebhookEvent::class]);

    expect(InboundWebhookEvent::find($old->id))->toBeNull()
        ->and(InboundWebhookEvent::find($recent->id))->not->toBeNull();
});
