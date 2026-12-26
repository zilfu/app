/** A status that is worth showing next to the plan. */
export type SubscriptionStatusBadge = {
  label: string;
  tone: "neutral" | "destructive";
};

const BADGES: Record<string, SubscriptionStatusBadge> = {
  trialing: { label: "Trial", tone: "neutral" },
  past_due: { label: "Past due", tone: "destructive" },
  unpaid: { label: "Unpaid", tone: "destructive" },
  incomplete: { label: "Incomplete", tone: "destructive" },
  incomplete_expired: { label: "Incomplete expired", tone: "destructive" },
  paused: { label: "Paused", tone: "neutral" },
  canceled: { label: "Cancelled", tone: "neutral" },
};

/** Get the badge of a status, or null when it is active or there is no subscription. */
export function subscriptionStatusBadge(status: string | null): SubscriptionStatusBadge | null {
  if (!status || status === "active") {
    return null;
  }

  // Show an unknown status as Stripe names it.
  return (
    BADGES[status] ?? {
      label: status.charAt(0).toUpperCase() + status.slice(1).replace(/_/g, " "),
      tone: "neutral",
    }
  );
}
