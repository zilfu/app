<?php

namespace App\Support;

use App\Models\User;
use App\Services\ConnectedAssistants;

/**
 * The props of the AI agents and API settings, which share one API key.
 *
 * This never creates the key, so `apiKey` can be null for an account without
 * one.
 */
class ApiSettingsProps
{
    /**
     * @return array{apiKey: array<string, mixed>|null, tokens: \Illuminate\Support\Collection<int, \App\Models\PersonalAccessToken>, assistants: list<array{id: string, name: string, last_used_at: string}>, mcpUrl: string, apiUrl: string}
     */
    public static function for(User $user): array
    {
        $key = $user->primaryApiToken();

        return [
            'apiKey' => $key === null ? null : [
                'id' => $key->id,
                'masked' => $key->maskedSecret(),
                'created_at' => $key->created_at,
                'last_used_at' => $key->last_used_at,
            ],
            /**
             * Every token except the API key.
             */
            'tokens' => $user->tokens()
                ->where('is_primary', false)
                ->latest()
                ->get(['id', 'name', 'created_at', 'last_used_at']),
            /**
             * The assistants that signed in through the browser.
             */
            'assistants' => app(ConnectedAssistants::class)->for($user),
            'mcpUrl' => url('/mcp/social-media'),
            'apiUrl' => url('/api'),
        ];
    }
}
