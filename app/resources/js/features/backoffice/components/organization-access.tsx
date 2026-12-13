import { Link } from "@inertiajs/react";
import type { BackofficeOrganizationAccess } from "../types";

function describe(entry: BackofficeOrganizationAccess): string {
  return `${entry.plan_label} via ${entry.organization.name}`;
}

/**
 * The line under a user's own plan that says whose plan they really run on.
 * Members never pay, so their own plan alone reads as "Free" or "No plan"
 * although an organization lets them in.
 */
export function OrganizationAccess({ access }: { access: BackofficeOrganizationAccess[] }) {
  const [granting, ...others] = access.filter((entry) => {
    return !entry.suspended;
  });

  // A suspended membership gives no access; it is named only when nothing
  // else does, to explain why a member is locked out.
  const suspended = access.find((entry) => {
    return entry.suspended;
  });

  const shown = granting ?? suspended;

  if (!shown) {
    return null;
  }

  return (
    <span className="truncate text-xs text-muted-foreground">
      {granting ? `${granting.plan_label} via ` : null}
      <Link
        href={`/backoffice/organizations/${shown.organization.id}`}
        className="font-medium hover:underline"
      >
        {shown.organization.name}
      </Link>
      {granting ? null : " (suspended)"}
      {others.length > 0 ? (
        <span title={others.map(describe).join(", ")}> +{others.length} more</span>
      ) : null}
    </span>
  );
}
