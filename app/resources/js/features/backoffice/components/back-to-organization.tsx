import { Link } from "@inertiajs/react";
import { ArrowLeftIcon } from "lucide-react";
import type { BackofficeOrganizationRef } from "../types";

/** The way back to the organization, or to the users when there is none. */
export function BackToOrganization({
  organization,
}: {
  organization: BackofficeOrganizationRef | null;
}) {
  return (
    <Link
      href={organization ? `/backoffice/organizations/${organization.id}` : "/backoffice/users"}
      className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
    >
      <ArrowLeftIcon className="size-4" />
      Back to {organization ? organization.name : "users"}
    </Link>
  );
}
