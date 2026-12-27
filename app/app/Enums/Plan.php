<?php

namespace App\Enums;

enum Plan: string
{
    /** Retired. Only accounts that had no subscription back then still hold it. */
    case Free = 'free';
    case Pro = 'pro';
    case Growth = 'growth';
    case Business = 'business';
    case Scale = 'scale';

    /**
     * No subscription and no legacy Free plan, so nothing can be connected or
     * published.
     */
    case None = 'none';

    public function accountLimit(): int
    {
        return match ($this) {
            self::None => 0,
            self::Free => 2,
            self::Pro => 10,
            self::Growth => 30,
            self::Business => 100,
            self::Scale => 300,
        };
    }

    public function monthlyPriceCents(): int
    {
        return match ($this) {
            self::None, self::Free => 0,
            self::Pro => 1900,
            self::Growth => 3900,
            self::Business => 7900,
            self::Scale => 17900,
        };
    }

    public function monthlyPostLimit(): ?int
    {
        return match ($this) {
            self::None => 0,
            self::Free => 15,
            default => null,
        };
    }

    /**
     * Get the largest team size, including the owner.
     */
    public function teamMemberLimit(): ?int
    {
        return match ($this) {
            self::None, self::Free => 1,
            default => null,
        };
    }

    public function label(): string
    {
        return match ($this) {
            self::None => 'No plan',
            self::Free => 'Free',
            self::Pro => 'Pro',
            self::Growth => 'Growth',
            self::Business => 'Business',
            self::Scale => 'Scale',
        };
    }

    public function priceId(): ?string
    {
        if (! $this->isPaid()) {
            return null;
        }

        return config('stripe.prices.'.$this->value);
    }

    public function isPaid(): bool
    {
        return $this !== self::Free && $this !== self::None;
    }

    public function offersTrial(): bool
    {
        return $this === self::Pro;
    }

    public static function fromStripePrice(?string $stripePriceId): self
    {
        if (! $stripePriceId) {
            return self::Free;
        }

        foreach (self::cases() as $plan) {
            if (! $plan->isPaid()) {
                continue;
            }

            if ($plan->priceId() === $stripePriceId) {
                return $plan;
            }
        }

        return self::Free;
    }

    /**
     * Get every plan an account can hold. None is left out, because it isn't a
     * plan.
     *
     * @return array<int, array{key: string, label: string, account_limit: int, monthly_price_cents: int, monthly_post_limit: ?int, team_member_limit: ?int, trial_available: bool}>
     */
    public static function catalog(): array
    {
        return array_map(fn (self $plan) => [
            'key' => $plan->value,
            'label' => $plan->label(),
            'account_limit' => $plan->accountLimit(),
            'monthly_price_cents' => $plan->monthlyPriceCents(),
            'monthly_post_limit' => $plan->monthlyPostLimit(),
            'team_member_limit' => $plan->teamMemberLimit(),
            'trial_available' => $plan->offersTrial(),
        ], array_values(array_filter(self::cases(), fn (self $plan) => $plan !== self::None)));
    }
}
