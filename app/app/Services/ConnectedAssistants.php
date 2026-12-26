<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Laravel\Passport\Client;
use Laravel\Passport\Passport;

/**
 * The assistants a person connected, such as Claude and ChatGPT.
 *
 * The same assistant on two computers is two clients. API keys are managed on
 * the REST API screen instead.
 */
class ConnectedAssistants
{
    /**
     * Assistants known by the site they return to, because a client chooses its
     * own name.
     */
    private const KNOWN = [
        'claude.ai' => 'Claude',
        'claude.com' => 'Claude',
        'chatgpt.com' => 'ChatGPT',
        'www.cursor.com' => 'Cursor',
        'vscode.dev' => 'VS Code',
        'insiders.vscode.dev' => 'VS Code',
    ];

    /**
     * Get a client's name, judged by the address it returns to.
     */
    public function name(Client $client, ?string $redirectUri = null): string
    {
        $redirectUri ??= $client->redirect_uris[0] ?? '';

        return self::KNOWN[$this->site($redirectUri)] ?? $client->name;
    }

    /**
     * Get the website an address belongs to, or null when it leads to a program
     * on the person's computer.
     */
    public function site(string $redirectUri): ?string
    {
        if (parse_url($redirectUri, PHP_URL_SCHEME) !== 'https') {
            return null;
        }

        return Str::lower((string) parse_url($redirectUri, PHP_URL_HOST)) ?: null;
    }

    /**
     * Get the assistants that can still act as this person, most recently used
     * first.
     *
     * Assistants renew their access token every hour of use, so its age tells
     * when they were last used.
     *
     * @return list<array{id: string, name: string, last_used_at: string}>
     */
    public function for(User $user): array
    {
        $lastUsed = $this->accessTokens($user)
            ->where('revoked', false)
            ->whereHas('refreshToken', fn (Builder $query) => $query
                ->where('revoked', false)
                ->where('expires_at', '>', now()))
            ->groupBy('client_id')
            ->selectRaw('client_id, max(created_at) as last_used_at')
            ->toBase()
            ->pluck('last_used_at', 'client_id');

        return Passport::client()->newQuery()
            ->findMany($lastUsed->keys())
            ->sortByDesc(fn (Client $client) => $lastUsed[$client->getKey()])
            ->map(fn (Client $client): array => [
                'id' => (string) $client->getKey(),
                'name' => $this->name($client),
                'last_used_at' => now()->parse($lastUsed[$client->getKey()])->toISOString(),
            ])
            ->values()
            ->all();
    }

    /**
     * End one assistant's access, or everyone's when none is named.
     */
    public function disconnect(User $user, ?string $clientId = null): void
    {
        $only = fn (Builder $query): Builder => $query
            ->when($clientId !== null, fn (Builder $query) => $query->where('client_id', $clientId));

        DB::transaction(function () use ($user, $only): void {
            // Revoke refresh tokens first, because they can still get a new
            // access token.
            Passport::refreshToken()->newQuery()
                ->whereIn('access_token_id', $only($this->accessTokens($user))->select('id'))
                ->update(['revoked' => true]);

            $only($this->accessTokens($user))->update(['revoked' => true]);

            // A code that was just approved has no token yet, but would get
            // one.
            $only(Passport::authCode()->newQuery()->where('user_id', $user->getKey()))
                ->update(['revoked' => true]);
        });
    }

    private function accessTokens(User $user): Builder
    {
        return Passport::token()->newQuery()->where('user_id', $user->getKey());
    }
}
