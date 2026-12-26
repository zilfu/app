import { Link } from "@inertiajs/react";
import { Badge } from "@zilfu/design/badge";
import { Button } from "@zilfu/design/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@zilfu/design/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@zilfu/design/tooltip";
import { ChevronRightIcon } from "lucide-react";
import { DATA_TABLE_HEADER_CLASS } from "@/components/data-table";
import { relativeTime } from "@/shared/lib/dates";
import type { BackofficeOrganizationSpace } from "../types";
import { DetailSection, SECTION_TABLE_CLASS } from "./detail-section";

/**
 * The organization's spaces, with the posts each one used this month.
 *
 * A space with another owner is marked, because it counts toward that owner's plan.
 */
export function OrganizationSpaces({ spaces }: { spaces: BackofficeOrganizationSpace[] }) {
  return (
    <DetailSection
      title="Spaces"
      empty={spaces.length === 0 && "This organization holds no spaces."}
    >
      <Table className={SECTION_TABLE_CLASS}>
        <TableHeader className={DATA_TABLE_HEADER_CLASS}>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead className="text-right">Posts this month</TableHead>
            <TableHead className="text-right">Accounts</TableHead>
            <TableHead className="text-right">Slots</TableHead>
            <TableHead>Last published</TableHead>
            <TableHead className="w-px" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {spaces.map((space) => {
            return (
              <TableRow key={space.id}>
                <TableCell className="font-medium">
                  <div className="flex items-center gap-2">
                    {space.name}
                    {!space.owned_by_organization_owner && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Badge variant="destructive" className="text-xs font-normal">
                            Other owner
                          </Badge>
                        </TooltipTrigger>
                        <TooltipContent>
                          Owned by {space.owner?.email ?? "someone else"}, so its usage counts
                          against that plan, not this one.
                        </TooltipContent>
                      </Tooltip>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-right text-sm tabular-nums">
                  {space.posts_this_month}
                </TableCell>
                <TableCell className="text-right text-sm text-muted-foreground tabular-nums">
                  {space.accounts_count}
                </TableCell>
                <TableCell className="text-right text-sm text-muted-foreground tabular-nums">
                  {space.slots_count}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {space.last_published_at ? relativeTime(space.last_published_at) : "Never"}
                </TableCell>
                <TableCell>
                  <Button variant="ghost" size="icon-sm" asChild>
                    <Link href={`/backoffice/spaces/${space.id}`} aria-label="View space">
                      <ChevronRightIcon />
                    </Link>
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </DetailSection>
  );
}
