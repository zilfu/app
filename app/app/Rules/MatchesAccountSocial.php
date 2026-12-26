<?php

namespace App\Rules;

use App\Models\Account;
use Closure;
use Illuminate\Contracts\Validation\DataAwareRule;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * Refuses a `social` that isn't the account's own platform.
 *
 * The limits follow `social` while publishing follows the account, so a
 * mismatch would only fail in the queue.
 */
class MatchesAccountSocial implements DataAwareRule, ValidationRule
{
    /** @var array<string, mixed> */
    private array $data = [];

    /**
     * @param  array<string, mixed>  $data
     */
    public function setData(array $data): static
    {
        $this->data = $data;

        return $this;
    }

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value) || ! preg_match('/^items\.(\d+)\./', $attribute, $matches)) {
            return;
        }

        $accountId = data_get($this->data, "items.{$matches[1]}.account_id");

        if (! is_numeric($accountId)) {
            return;
        }

        $social = Account::query()->whereKey((int) $accountId)->value('social');

        /**
         * AccountInSpace refuses unknown accounts.
         */
        if ($social === null || $social === $value) {
            return;
        }

        $fail('The platform must match the account this post is going to.');
    }
}
