import { Badge } from "@zilfu/design/badge";
import { subscriptionStatusBadge } from "../domain/subscription-status";
import type { BackofficeOrganizationQuota } from "../types";

/** The plan, with the status of its subscription unless it is active. */
export function PlanBadge({
  plan,
}: {
  plan: Pick<BackofficeOrganizationQuota, "plan_label" | "is_gifted" | "subscription_status">;
}) {
  const status = subscriptionStatusBadge(plan.subscription_status);

  return (
    <>
      <Badge variant={plan.is_gifted ? "secondary" : "outline"} className="font-normal">
        {plan.is_gifted ? "Gifted" : plan.plan_label}
      </Badge>
      {status && (
        <Badge
          variant="secondary"
          className={
            status.tone === "destructive"
              ? "border-transparent bg-destructive/10 font-normal text-destructive"
              : "font-normal"
          }
        >
          {status.label}
        </Badge>
      )}
    </>
  );
}
