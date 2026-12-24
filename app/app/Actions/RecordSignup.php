<?php

namespace App\Actions;

use App\Jobs\ReportSignupToMeta;
use App\Models\AdAttribution;
use App\Models\User;
use App\Services\MetaConversionsApi;
use App\Support\CookieConsent;
use Illuminate\Http\Request;

/**
 * Records a new account in product analytics and, with marketing consent, in
 * Meta's Conversions API. The browser reports the same sign-up to the Meta
 * pixel under the same event id (registration-tracking.ts), so Meta counts it
 * once. Call it only when an account is created, never on a returning login.
 */
class RecordSignup
{
    public function __construct(private CaptureProductEvent $events, private MetaConversionsApi $meta) {}

    public function handle(Request $request, User $user, string $method): void
    {
        $eventId = $this->events->handle($request, 'signed_up', ['method' => $method]);

        if ($eventId === null || ! $this->meta->isConfigured() || ! CookieConsent::allowsMarketing($request)) {
            return;
        }

        // Kept for the first payment, which ReportFirstPayment reports.
        AdAttribution::query()->create([
            'user_id' => $user->id,
            'fbp' => $request->cookie('_fbp'),
            'fbc' => $request->cookie('_fbc'),
        ]);

        ReportSignupToMeta::dispatch([
            'event_id' => $eventId,
            'event_time' => now()->getTimestamp(),
            'email' => $user->email,
            'user_id' => $user->id,
            'ip' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'fbp' => $request->cookie('_fbp'),
            'fbc' => $request->cookie('_fbc'),
            // Without the query: Google's callback carries a sign-in code there.
            'source_url' => $request->url(),
        ]);
    }
}
