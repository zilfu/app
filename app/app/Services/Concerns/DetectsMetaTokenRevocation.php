<?php

namespace App\Services\Concerns;

use Illuminate\Http\Client\RequestException;

trait DetectsMetaTokenRevocation
{
    /**
     * Meta reports a revoked token with code 190.
     *
     * Only 4xx responses count, because Threads can send the same body with a
     * 5xx while the token still works. Threads also uses code 100 with
     * "Authentication Error", but code 100 alone covers other failures.
     */
    protected function isTokenRevoked(\Throwable $e): bool
    {
        if (! $e instanceof RequestException || ! $e->response->clientError()) {
            return false;
        }

        $error = $e->response->json('error');

        if (! is_array($error) || ! in_array($error['type'] ?? null, ['OAuthException', 'THApiException'], true)) {
            return false;
        }

        $code = (int) ($error['code'] ?? 0);

        if ($code === 190) {
            return true;
        }

        return $code === 100
            && mb_strtolower(trim((string) ($error['message'] ?? ''))) === 'authentication error';
    }
}
