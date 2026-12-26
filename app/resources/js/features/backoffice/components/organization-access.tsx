import { Badge } from "@zilfu/design/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@zilfu/design/tooltip";
import type { BackofficeOrganizationAccess } from "../types";

/**
 * The organizations the user belongs to, with the plan of each.
 *
 * Members don't pay, so their own plan doesn't tell what they can use.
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
                {/* A suspended member has no access. */}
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
