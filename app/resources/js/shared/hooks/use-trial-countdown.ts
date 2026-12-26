import { usePage } from "@inertiajs/react";
import { usePermissions } from "./use-permissions";

const DAY_MS = 86_400_000;

/** Get the days left, rounded up. */
export function trialDaysLeft(endsAt: string, now: number = Date.now()): number {
  return Math.max(1, Math.ceil((Date.parse(endsAt) - now) / DAY_MS));
}

/**
 * Get the days left in the trial, for an owner without a card.
 *
 * Null for everyone else, because a trial with a card continues by itself.
 */
export function useTrialCountdown(): { days: number } | null {
  const { quota } = usePage().props;
  const { isOwner } = usePermissions();

  if (!isOwner || !quota?.on_trial || quota.has_payment_method || !quota.trial_ends_at) {
    return null;
  }

  return { days: trialDaysLeft(quota.trial_ends_at) };
}
