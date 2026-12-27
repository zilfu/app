<?php

namespace App\Services\OAuth\Drivers;

use App\Exceptions\OAuthConnectRefusedException;
use Illuminate\Support\Facades\Http;

class YouTubeDriver extends GoogleDriver
{
    protected function social(): string
    {
        return 'youtube';
    }

    /**
     * Get the channel's profile.
     *
     * The username is the channel's handle, or its id when it has none, because
     * profile links are built from it. The channel's title goes in
     * `display_name`.
     */
    public function getUserProfile(string $accessToken): array
    {
        $response = Http::withToken($accessToken)
            ->get('https://www.googleapis.com/youtube/v3/channels', [
                'part' => 'snippet',
                'mine' => 'true',
            ])->throw()->json();

        $channel = $response['items'][0] ?? throw new OAuthConnectRefusedException('This Google account has no YouTube channel. Create one on YouTube, then connect it here.');

        $handle = ltrim((string) ($channel['snippet']['customUrl'] ?? ''), '@');
        $username = $handle === '' ? $channel['id'] : $handle;
        $title = trim((string) ($channel['snippet']['title'] ?? ''));

        return [
            'id' => $channel['id'],
            'username' => $username,
            'display_name' => $title === '' ? $username : $title,
            'avatar_url' => $channel['snippet']['thumbnails']['default']['url'] ?? null,
        ];
    }
}
