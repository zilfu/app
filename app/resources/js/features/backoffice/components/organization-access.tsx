import { Badge } from "@zilfu/design/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@zilfu/design/tooltip";
import type { BackofficeOrganizationAccess } from "../types";

/**
 * The count beside a user's own plan of the organizations they belong to, with
 * each one's plan a hover away. Members never pay, so their own plan alone
 * reads as "Free" or "No plan" although an organization lets them in.
 */
export function OrganizationAccess({ access }: { access: BackofficeOrganizationAccess[] }) {
  if (access.length === 0) {
    return null;
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge
          variant="secondary"
          className="font-normal tabular-nums"
          tabIndex={0}
          aria-label={`${access.length} organization ${access.length === 1 ? "plan" : "plans"}`}
        >
          +{access.length}
        </Badge>
      </TooltipTrigger>
      <TooltipContent>
        <ul className="flex flex-col gap-0.5">
          {access.map((entry) => {
            return (
              <li key={entry.organization.id}>
                {/* A suspended membership gives no access, so its plan is left out. */}
                {entry.suspended
                  ? `${entry.organization.name} (suspended)`
                  : `${entry.plan_label} via ${entry.organization.name}`}
              </li>
            );
          })}
        </ul>
      </TooltipContent>
    </Tooltip>
  );
}
