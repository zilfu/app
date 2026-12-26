<?php

namespace App\Http\Controllers\Webhooks;

use App\Enums\InboundWebhookEventKind;
use App\Http\Controllers\Controller;
use App\Jobs\ProcessInboundComment;
use App\Models\InboundWebhookEvent;
use App\Services\Comments\CommentManager;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Str;

/**
 * Receives Meta's comment webhooks, one route per platform.
 *
 * Every hit is recorded, so the backoffice can show the webhooks' health.
 */
class CommentWebhookController extends Controller
{
    /**
     * Answer Meta's subscription check. PHP turns the dots in the query keys
     * into underscores.
     */
    public function verify(Request $request, string $social): Response
    {
        $token = config("services.{$social}.webhook_verify_token");

        $verified = $request->query('hub_mode') === 'subscribe'
            && is_string($token) && $token !== ''
            && hash_equals($token, (string) $request->query('hub_verify_token'));

        InboundWebhookEvent::record($social, InboundWebhookEventKind::Verification, [
            'verified' => $verified,
            'hub_mode' => $request->query('hub_mode'),
        ]);

        abort_unless($verified, 403);

        return response((string) $request->query('hub_challenge'), 200)
            ->header('Content-Type', 'text/plain');
    }

    /**
     * Verify the signature and queue a job for each comment, so Meta gets its
     * answer immediately.
     */
    public function handle(Request $request, CommentManager $manager, string $social): JsonResponse
    {
        $driver = $manager->driver($social);

        if (! $driver->verifyWebhookSignature($request->getContent(), $request->header('X-Hub-Signature-256'))) {
            InboundWebhookEvent::record($social, InboundWebhookEventKind::InvalidSignature, [
                'raw' => Str::limit($request->getContent(), 10000),
            ]);

            abort(403);
        }

        $rows = $driver->parseWebhookPayload($request->json()->all());

        InboundWebhookEvent::record($social, InboundWebhookEventKind::Received, $request->json()->all(), count($rows));

        foreach ($rows as $row) {
            ProcessInboundComment::dispatch($row);
        }

        return response()->json(['received' => true]);
    }
}
