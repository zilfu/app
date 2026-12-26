<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Laravel\Passport\Client;
use Laravel\Passport\Passport;

/**
 * The assistants a person let into their account, such as Claude and ChatGPT.
 *
 * Each one registers itself as an OAuth client when it connects, so the same
 * assistant on two computers is two clients, and each can be disconnected on
 * its own. API keys are not listed here: they are Sanctum tokens, managed on
 * the REST APIs screen.
 */
class ConnectedAssistants
{
    /**
     * Assistants known by the site they return to. A client picks its own
     * name, so the name is only believed when nothing better is known.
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
     * What to call a client, judged by the address it returns to: the one of
     * this sign-in when given, the first it registered otherwise.
     */
    public function name(Client $client, ?string $redirectUri = null): string
    {
        $redirectUri ??= $client->redirect_uris[0] ?? '';

        return self::KNOWN[$this->site($redirectUri)] ?? $client->name;
    }

    /**
     * The website an address belongs to, or null when it leads to a program
     * on the person's own computer: a localhost port or an app's own scheme.
     */
    public function site(string $redirectUri): ?string
    {
        if (parse_url($redirectUri, PHP_URL_SCHEME) !== 'https') {
            return null;
        }

        return Str::lower((string) parse_url($redirectUri, PHP_URL_HOST)) ?: null;
    }

    /**
     * The assistants that can still act as this person, the last used first.
     *
     * One is connected for as long as it holds a refresh token that works. It
     * trades that for a new access token every hour it is in use, so the age
     * of the newest access token tells when it was last used.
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
     * End one assistant's access at once, or everyone's when none is named.
     */
    public function disconnect(User $user, ?string $clientId = null): void
    {
        $only = fn (Builder $query): Builder => $query
            ->when($clientId !== null, fn (Builder $query) => $query->where('client_id', $clientId));

        DB::transaction(function () use ($user, $only): void {
            // Refresh tokens first: one of them could still buy a new access token.
            Passport::refreshToken()->newQuery()
                ->whereIn('access_token_id', $only($this->accessTokens($user))->select('id'))
                ->update(['revoked' => true]);

            $only($this->accessTokens($user))->update(['revoked' => true]);

            // A code approved a moment ago has no token yet, but would get one.
            $only(Passport::authCode()->newQuery()->where('user_id', $user->getKey()))
                ->update(['revoked' => true]);
        });
    }

    private function accessTokens(User $user): Builder
    {
        return Passport::token()->newQuery()->where('user_id', $user->getKey());
    }
}
