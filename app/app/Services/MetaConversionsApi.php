<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class MetaConversionsApi
{
    public function isConfigured(): bool
    {
        return filled(config('telemetry.meta_pixel_id')) && filled(config('services.meta_conversions_api.token'));
    }

    /**
     * @param  array{
     *     event_id: string,
     *     event_time: int,
     *     email: string,
     *     user_id: int|string,
     *     ip?: string|null,
     *     user_agent?: string|null,
     *     fbp?: string|null,
     *     fbc?: string|null,
     *     source_url: string,
     * }  $signup
     */
    public function completeRegistration(array $signup): void
    {
        $this->send([
            'event_name' => 'CompleteRegistration',
            'event_time' => $signup['event_time'],
            'event_id' => $signup['event_id'],
            'action_source' => 'website',
            'event_source_url' => $signup['source_url'],
        ], $signup);
    }

    /**
     * Report the first payment of someone who signed up with marketing consent.
     *
     * @param  array{
     *     event_id: string,
     *     event_time: int,
     *     email: string,
     *     user_id: int|string,
     *     fbp?: string|null,
     *     fbc?: string|null,
     *     value: float,
     *     currency: string,
     * }  $payment
     */
    public function subscribe(array $payment): void
    {
        $this->send([
            'event_name' => 'Subscribe',
            'event_time' => $payment['event_time'],
            'event_id' => $payment['event_id'],
            // Stripe charges the card when the trial ends, without anyone on a
            // page.
            'action_source' => 'system_generated',
            'custom_data' => [
                'value' => $payment['value'],
                'currency' => $payment['currency'],
            ],
        ], $payment);
    }

    /**
     * Meta wants the email and account id hashed, and the rest as it is.
     *
     * @param  array<string, mixed>  $event
     * @param  array<string, mixed>  $person
     */
    private function send(array $event, array $person): void
    {
        if (! $this->isConfigured()) {
            return;
        }

        $config = config('services.meta_conversions_api');
        $pixelId = config('telemetry.meta_pixel_id');

        Http::timeout(5)
            ->post("https://graph.facebook.com/{$config['graph_version']}/{$pixelId}/events", array_filter([
                'data' => [[
                    ...$event,
                    'user_data' => array_filter([
                        'em' => hash('sha256', Str::lower(trim($person['email']))),
                        'external_id' => hash('sha256', (string) $person['user_id']),
                        'client_ip_address' => $person['ip'] ?? null,
                        'client_user_agent' => $person['user_agent'] ?? null,
                        'fbp' => $person['fbp'] ?? null,
                        'fbc' => $person['fbc'] ?? null,
                    ]),
                ]],
                'test_event_code' => $config['test_event_code'],
                // Sent in the body, because Sentry records request URLs.
                'access_token' => $config['token'],
            ]))
            ->throw();
    }
}
