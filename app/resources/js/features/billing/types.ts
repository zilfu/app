import type { CurrentPlanKey, PlanInfo } from "@/shared/types";

export type { PlanInfo } from "@/shared/types";

export type SubscriptionInfo = {
  subscribed: boolean;
  is_gifted: boolean;
  plan: CurrentPlanKey;
  plans: PlanInfo[];
  ends_at: string | null;
  on_grace_period: boolean;
  accounts_used: number;
  max_connectable_accounts: number | null;
  posts_used_this_month: number;
  monthly_post_limit: number | null;
  on_trial: boolean;
  trial_ends_at: string | null;
  /** Whether there is a card. A trial with one becomes a paid plan when it ends. */
  has_payment_method: boolean;
  /**
   * Whether Stripe is retrying a failed payment. The user is still `subscribed`
   * meanwhile.
   */
  past_due: boolean;
};
