<?php

namespace App\Rules;

use App\Models\Account;
use Closure;
use Illuminate\Contracts\Validation\DataAwareRule;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * Refuses an account that isn't in the space the post is created in.
 *
 * `exists` only checks that the account exists, and nothing later checks its
 * space.
 */
class AccountInSpace implements DataAwareRule, ValidationRule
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

    /**
     * The same message as `exists`, so nobody learns about accounts in other
     * spaces.
     */
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        $spaceId = $this->data['space_id'] ?? null;

        if (! is_numeric($value) || ! is_numeric($spaceId)) {
            return;
        }

        $belongs = Account::query()
            ->whereKey((int) $value)
            ->where('space_id', (int) $spaceId)
            ->exists();

        if (! $belongs) {
            $fail('Account not found.');
        }
    }
}
