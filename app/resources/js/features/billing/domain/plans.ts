import type { CurrentPlanKey, PlanKey } from "@/shared/types";
import type { PlanInfo } from "../types";

export const POPULAR_PLAN: PlanKey = "pro";

export const PLAN_TAGLINES: Record<PlanKey, string> = {
  free: "For solo creators just starting to build an audience.",
  pro: "For creators running a few brands.",
  growth: "For small teams with a few clients.",
  business: "For agencies managing many clients.",
  scale: "For larger agencies and operators.",
};

export const PLAN_SUPPORT: Record<PlanKey, string> = {
  free: "Community support",
  pro: "Priority support",
  growth: "Priority support",
  business: "Priority support",
  scale: "Priority support",
};

export function formatPrice(cents: number): string {
  return (cents / 100).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
  });
}

export function labelOf(plans: PlanInfo[], key: CurrentPlanKey): string {
  if (key === "none") {
    return "No plan";
  }

  return (
    plans.find((p) => {
      return p.key === key;
    })?.label ?? key
  );
}

/** Get what a plan includes, in the order it is listed. */
export function planFeatures(plan: PlanInfo): string[] {
  return [
    `${plan.account_limit} social ${plan.account_limit === 1 ? "account" : "accounts"}`,
    plan.monthly_post_limit === null
      ? "Unlimited posts"
      : `${plan.monthly_post_limit} posts / month`,
    "Unlimited workspaces",
    plan.team_member_limit === null ? "Unlimited team members" : `${plan.team_member_limit} user`,
    "Analytics",
    "Link in bio",
    "Webhooks",
    "REST APIs",
    PLAN_SUPPORT[plan.key],
  ];
}

export type PaywallSummary = {
  note: string;
  action: string;
};

/** Get the text next to the pay button. Checkout has no trial, so it charges today. */
export function paywallSummary(plan: PlanInfo): PaywallSummary {
  const price = formatPrice(plan.monthly_price_cents);

  return {
    note: `${plan.label} is ${price}/month, billed monthly. Cancel anytime from Billing.`,
    action: `Subscribe for ${price}/month`,
  };
}
