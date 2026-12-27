<?php

namespace App\Services\OAuth;

use App\Contracts\DeclaresRefreshWindow;
use App\Contracts\OAuthDriver;
use App\Exceptions\OAuthRefreshException;
use App\Models\Account;
use App\Models\User;
use App\Services\OAuth\Drivers\BlueskyDriver;
use App\Services\OAuth\Drivers\FacebookDriver;
use App\Services\OAuth\Drivers\InstagramDriver;
use App\Services\OAuth\Drivers\LinkedInDriver;
use App\Services\OAuth\Drivers\PinterestDriver;
use App\Services\OAuth\Drivers\ThreadsDriver;
use App\Services\OAuth\Drivers\TikTokDriver;
use App\Services\OAuth\Drivers\XDriver;
use App\Services\OAuth\Drivers\YouTubeDriver;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Cache;

class OAuthManager
{
    /**
     * The config keys a social needs, where they aren't the usual three.
     *
     * Bluesky has no developer portal, so it only needs a key of our own.
     *
     * @var array<string, list<string>>
     */
    private const REQUIRED_KEYS = [
        'tiktok' => ['client_key', 'client_secret', 'redirect_uri'],
        'bluesky' => ['private_key'],
    ];

    /**
     * The default margin before expiry, in seconds. Drivers with short-lived
     * tokens declare their own.
     */
    private const DEFAULT_REFRESH_WINDOW = 3600;

    /**
     * The renewal margins already resolved, by social.
     *
     * @var array<string, int>
     */
    private array $refreshWindows = [];

    /** @var array<string, class-string<OAuthDriver>> */
    protected array $drivers = [
        'threads' => ThreadsDriver::class,
        'tiktok' => TikTokDriver::class,
        'facebook' => FacebookDriver::class,
        'instagram' => InstagramDriver::class,
        'pinterest' => PinterestDriver::class,
        'linkedin' => LinkedInDriver::class,
        'x' => XDriver::class,
        'youtube' => YouTubeDriver::class,
        'bluesky' => BlueskyDriver::class,
    ];

    public function __construct(private readonly PlatformSwitches $switches) {}

    public function driver(string $social): OAuthDriver
    {
        if (! isset($this->drivers[$social])) {
            throw new \InvalidArgumentException("Unsupported OAuth social: {$social}");
        }

        return app($this->drivers[$social]);
    }

    /**
     * Get every social with a driver, whether or not it is enabled.
     *
     * @return string[]
     */
    public function supported(): array
    {
        return array_keys($this->drivers);
    }

    /**
     * Get the socials that are on for everyone, or for the given person.
     *
     * @return string[]
     */
    public function enabled(?User $owner = null): array
    {
        return array_values(array_filter(
            $this->supported(),
            fn (string $social): bool => $this->isEnabled($social, $owner),
        ));
    }

    /**
     * Determine if a social has a driver and its OAuth keys, and is switched on
     * in the backoffice, for everyone or for the given person.
     *
     * The person is the owner of the space, so the whole team can use what the
     * owner was given.
     */
    public function isEnabled(string $social, ?User $owner = null): bool
    {
        return isset($this->drivers[$social])
            && $this->missingEnv($social) === []
            && ($this->switches->isOn($social)
                || ($owner !== null && $this->switches->isPicked($social, $owner)));
    }

    /**
     * Determine if an account's social is on for the owner of its space.
     */
    public function isEnabledFor(Account $account): bool
    {
        /**
         * The owner only matters for a platform that is off.
         */
        $owner = $this->switches->isOn($account->social) ? null : $account->space?->user;

        return $this->isEnabled($account->social, $owner);
    }

    /**
     * Get the connected accounts of the given socials that are on for their
     * owner.
     *
     * @param  string[]  $socials
     * @return Collection<int, Account>
     */
    public function connectedAccounts(array $socials): Collection
    {
        $accounts = Account::query()
            ->whereNull('disconnected_at')
            ->whereIn('social', $socials)
            ->get();

        $accounts
            ->reject(fn (Account $account): bool => $this->switches->isOn($account->social))
            ->load('space.user');

        return $accounts->filter($this->isEnabledFor(...))->values();
    }

    /**
     * Get the env variables a social still needs. An empty value counts as
     * missing.
     *
     * @return list<string>
     */
    public function missingEnv(string $social): array
    {
        $keys = self::REQUIRED_KEYS[$social] ?? ['client_id', 'client_secret', 'redirect_uri'];
        $missing = array_filter($keys, fn (string $key): bool => blank(config("services.{$social}.{$key}")));

        return array_values(array_map(fn (string $key): string => strtoupper("{$social}_{$key}"), $missing));
    }

    /**
     * Refresh the account's access token when it is about to expire.
     *
     * Disconnects the account when the refresh permanently fails.
     *
     * A disabled social is never sent to the provider, because blank
     * credentials could wrongly disconnect the account.
     */
    public function ensureFreshToken(Account $account): void
    {
        $session = json_decode($account->session, true);

        if (! $this->needsRefresh($session, $account->social)) {
            return;
        }

        if (! $this->isEnabledFor($account)) {
            if (Carbon::parse($session['expires_at'])->isFuture()) {
                return;
            }

            $platform = config("oauth.platform_names.{$account->social}", $account->social);

            throw new OAuthRefreshException("{$platform} is not available right now, so this account's connection could not be renewed.");
        }

        $this->renew($account, fn (?array $session): bool => $this->needsRefresh($session, $account->social));
    }

    /**
     * Renew the account's tokens, if they are still due once the lock is held.
     *
     * Every renewal goes through here, because some providers rotate the refresh
     * token and end the connection when an old one is used again.
     *
     * @param  callable(array<string, mixed>|null): bool  $isDue
     * @return bool whether the tokens were renewed
     *
     * @throws OAuthRefreshException
     */
    public function renew(Account $account, callable $isDue): bool
    {
        return Cache::lock("oauth-refresh:{$account->id}", 60)->block(15, function () use ($account, $isDue): bool {
            $account->refresh();

            $session = json_decode($account->session, true);

            if (! $isDue($session)) {
                return false;
            }

            try {
                $tokens = $this->driver($account->social)->refresh($session);
            } catch (OAuthRefreshException $e) {
                if ($e->requiresReconnect) {
                    $account->update(['disconnected_at' => now()]);
                }

                throw $e;
            }

            $account->update(['session' => $this->encodeSession($tokens, $session)]);

            $account->refresh();

            return true;
        });
    }

    /**
     * Encode the session to store for a driver's tokens. A provider that sends
     * no new refresh token keeps the previous one, and so does whatever else a
     * driver keeps under `session`.
     *
     * @param  array<string, mixed>  $tokens
     * @param  array<string, mixed>  $previous
     */
    public function encodeSession(array $tokens, array $previous = []): string
    {
        return json_encode(array_filter([
            ...$previous,
            ...($tokens['session'] ?? []),
            'access_token' => $tokens['access_token'],
            'expires_at' => now()->addSeconds($tokens['expires_in'])->toIso8601String(),
            'refresh_token' => $tokens['refresh_token'] ?? $previous['refresh_token'] ?? null,
        ]));
    }

    /**
     * @param  array<string, mixed>|null  $session
     */
    private function needsRefresh(?array $session, ?string $social = null): bool
    {
        if (! isset($session['access_token'], $session['expires_at'])) {
            return false;
        }

        return ! Carbon::parse($session['expires_at'])
            ->isAfter(now()->addSeconds($this->refreshWindowSeconds($social)));
    }

    /**
     * Get the renewal margin for a social, in seconds.
     */
    private function refreshWindowSeconds(?string $social): int
    {
        if ($social === null || ! isset($this->drivers[$social])) {
            return self::DEFAULT_REFRESH_WINDOW;
        }

        if (! is_a($this->drivers[$social], DeclaresRefreshWindow::class, true)) {
            return self::DEFAULT_REFRESH_WINDOW;
        }

        if (isset($this->refreshWindows[$social])) {
            return $this->refreshWindows[$social];
        }

        /** @var DeclaresRefreshWindow $driver */
        $driver = $this->driver($social);

        return $this->refreshWindows[$social] = $driver->refreshWindowSeconds();
    }
}
