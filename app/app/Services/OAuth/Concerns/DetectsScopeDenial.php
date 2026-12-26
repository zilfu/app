<?php

namespace App\Services\OAuth\Concerns;

use App\Enums\AccountCapability;
use App\Models\Account;
use App\Services\OAuth\AccountScopes;
use Illuminate\Http\Client\RequestException;

/**
 * Records on the account that a platform refused a call for want of a
 * permission.
 *
 * A missing permission must not disconnect the account, because the rest still
 * works. A dead token does: see DetectsMetaTokenRevocation.
 */
trait DetectsScopeDenial
{
    /**
     * Meta uses code 10 for a permission that was never granted, and code 100
     * with subcode 33 for a field the token can't see. Code 100 alone also
     * covers malformed requests.
     */
    protected function isScopeDenied(\Throwable $e): bool
    {
        if (! $e instanceof RequestException) {
            return false;
        }

        if ($e->response->status() === 403) {
            return true;
        }

        $error = $e->response->json('error');

        if (! is_array($error)) {
            return false;
        }

        $code = (int) ($error['code'] ?? 0);

        if ($code === 10) {
            return true;
        }

        return $code === 100 && (int) ($error['error_subcode'] ?? 0) === 33;
    }

    /**
     * Record the refusal without swallowing the original exception.
     */
    protected function recordScopeDenial(Account $account, AccountCapability $capability, \Throwable $e): void
    {
        if (! $this->isScopeDenied($e)) {
            return;
        }

        app(AccountScopes::class)->recordCapabilityDenied($account, $capability);
    }
}
