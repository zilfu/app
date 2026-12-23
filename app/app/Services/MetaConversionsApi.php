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
     * Meta wants the email and account id hashed, and the rest as it is.
     *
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
        if (! $this->isConfigured()) {
            return;
        }

        $config = config('services.meta_conversions_api');
        $pixelId = config('telemetry.meta_pixel_id');

        Http::timeout(5)
            ->post("https://graph.facebook.com/{$config['graph_version']}/{$pixelId}/events", array_filter([
                'data' => [[
                    'event_name' => 'CompleteRegistration',
                    'event_time' => $signup['event_time'],
                    'event_id' => $signup['event_id'],
                    'action_source' => 'website',
                    'event_source_url' => $signup['source_url'],
                    'user_data' => array_filter([
                        'em' => hash('sha256', Str::lower(trim($signup['email']))),
                        'external_id' => hash('sha256', (string) $signup['user_id']),
                        'client_ip_address' => $signup['ip'] ?? null,
                        'client_user_agent' => $signup['user_agent'] ?? null,
                        'fbp' => $signup['fbp'] ?? null,
                        'fbc' => $signup['fbc'] ?? null,
                    ]),
                ]],
                'test_event_code' => $config['test_event_code'],
                // In the body, not the URL: Sentry records request URLs.
                'access_token' => $config['token'],
            ]))
            ->throw();
    }
}
