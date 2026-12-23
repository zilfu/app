<?php

namespace App\Support;

use Illuminate\Http\Request;

final class CookieConsent
{
    /** The browser and server read the same versioned consent contract. */
    private static function manifest(): array
    {
        static $manifest;

        return $manifest ??= json_decode(
            file_get_contents(dirname(__DIR__, 3).'/packages/telemetry/consent.json'),
            true,
            flags: JSON_THROW_ON_ERROR,
        );
    }

    public static function name(): string
    {
        return self::manifest()['cookieName'];
    }

    public static function version(): int
    {
        return self::manifest()['version'];
    }

    /** The browser applies the same rules in packages/telemetry/src/consent.ts. */
    public static function allowsMarketing(Request $request): bool
    {
        $latest = null;

        foreach (self::cookies($request) as $cookie) {
            $consent = self::parse($cookie);

            if ($consent === null) {
                return false;
            }

            if ($latest !== null && $consent['ts'] == $latest['ts']) {
                $latest['marketing'] = $latest['marketing'] && $consent['marketing'];
            } elseif ($latest === null || $consent['ts'] > $latest['ts']) {
                $latest = $consent;
            }
        }

        return $latest['marketing'] ?? false;
    }

    /**
     * PHP keeps one cookie per name, which can hide a newer choice saved for
     * another domain, so read them all from the header.
     *
     * @return array<int, string>
     */
    private static function cookies(Request $request): array
    {
        $prefix = self::name().'=';

        return collect(explode(';', (string) $request->header('Cookie')))
            ->map(fn (string $entry) => trim($entry))
            ->filter(fn (string $entry) => str_starts_with($entry, $prefix))
            ->map(fn (string $entry) => rawurldecode(substr($entry, strlen($prefix))))
            ->values()
            ->whenEmpty(fn ($cookies) => $cookies->push((string) $request->cookie(self::name())))
            ->all();
    }

    /**
     * @return array{marketing: bool, ts: int|float}|null
     */
    private static function parse(string $cookie): ?array
    {
        $consent = json_decode($cookie, true);

        $valid = is_array($consent)
            && ($consent['v'] ?? null) === self::version()
            && is_bool($consent['analytics'] ?? null)
            && is_bool($consent['marketing'] ?? false)
            && (is_int($consent['ts'] ?? null) || is_float($consent['ts'] ?? null))
            && now()->getTimestampMs() < $consent['ts'] + self::manifest()['maxAgeSeconds'] * 1000;

        return $valid ? ['marketing' => $consent['marketing'] ?? false, 'ts' => $consent['ts']] : null;
    }
}
