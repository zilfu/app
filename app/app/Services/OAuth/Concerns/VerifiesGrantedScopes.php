<?php

namespace App\Services\OAuth\Concerns;

use App\Exceptions\OAuthScopeDeniedException;

trait VerifiesGrantedScopes
{
    /**
     * Reject a connection whose token lacks scopes we asked for, and return the
     * granted ones.
     *
     * Consent screens let users deselect scopes, which would otherwise only
     * fail much later. Null means the platform told us nothing.
     *
     * @param  string|array<int, string>|null  $granted
     * @return list<string>|null
     */
    protected function ensureScopesGranted(string $social, string|array|null $granted): ?array
    {
        $grantedScopes = $this->normalizeScopes($granted);

        if ($grantedScopes === []) {
            return null;
        }

        $missing = array_values(array_diff(
            $this->normalizeScopes(config("services.{$social}.scopes")),
            $grantedScopes,
        ));

        if ($missing !== []) {
            throw new OAuthScopeDeniedException($missing);
        }

        return $grantedScopes;
    }

    /**
     * Scopes arrive separated by commas or spaces, or already as an array.
     *
     * @param  string|array<int, string>|null  $scopes
     * @return list<string>
     */
    protected function normalizeScopes(string|array|null $scopes): array
    {
        $values = is_array($scopes)
            ? $scopes
            : preg_split('/[\s,]+/', (string) $scopes, -1, PREG_SPLIT_NO_EMPTY);

        return array_values(array_unique(array_filter(
            array_map(trim(...), $values ?: []),
            fn (string $scope): bool => $scope !== '',
        )));
    }
}
