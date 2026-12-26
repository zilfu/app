<?php

namespace App\Services\LinkPreview;

use InvalidArgumentException;

/**
 * Guards outbound requests to user-supplied URLs against SSRF.
 *
 * Only public addresses are allowed. Redirects can't be trusted either, so
 * callers check every hop.
 */
class UrlGuard
{
    /**
     * @throws InvalidArgumentException when the URL must not be fetched
     */
    public function assertFetchable(string $url): void
    {
        $parts = parse_url($url);

        if (! is_array($parts) || ! isset($parts['scheme'], $parts['host'])) {
            throw new InvalidArgumentException('The URL is malformed.');
        }

        if (! in_array(strtolower($parts['scheme']), ['http', 'https'], true)) {
            throw new InvalidArgumentException('Only http and https URLs can be previewed.');
        }

        foreach ($this->resolve($parts['host']) as $ip) {
            if (! $this->isPubliclyRoutable($ip)) {
                throw new InvalidArgumentException('That host is not publicly reachable.');
            }
        }
    }

    /**
     * Get every address of the host, so one that is both public and private is
     * refused.
     *
     * @return list<string>
     */
    private function resolve(string $host): array
    {
        $host = trim($host, '[]');

        if (filter_var($host, FILTER_VALIDATE_IP) !== false) {
            return [$host];
        }

        $ips = array_merge(
            gethostbynamel($host) ?: [],
            array_column(@dns_get_record($host, DNS_AAAA) ?: [], 'ipv6'),
        );

        if ($ips === []) {
            throw new InvalidArgumentException('That host could not be resolved.');
        }

        return array_values($ips);
    }

    private function isPubliclyRoutable(string $ip): bool
    {
        return filter_var(
            $ip,
            FILTER_VALIDATE_IP,
            FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE,
        ) !== false;
    }
}
