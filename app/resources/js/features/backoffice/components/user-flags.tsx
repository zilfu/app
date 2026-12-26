import { Badge } from "@zilfu/design/badge";
import { Switch } from "@zilfu/design/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@zilfu/design/table";
import { DATA_TABLE_HEADER_CLASS } from "@/components/data-table";
import type { BackofficeUserFlag } from "../types";
import { useSetFlag } from "../use-cases/use-set-flag";
import { DetailSection, SECTION_TABLE_CLASS } from "./detail-section";

/**
 * The feature flags of a user.
 *
 * A flag that is on for everyone applies whatever the user's own flag is.
 */
export function UserFlags({ userId, flags }: { userId: number; flags: BackofficeUserFlag[] }) {
  const { setFlag } = useSetFlag(userId);

  return (
    <DetailSection
      title="Feature flags"
      description="Features that are being tried out, turned on for this user alone."
    >
      <Table className={SECTION_TABLE_CLASS}>
        <TableHeader className={DATA_TABLE_HEADER_CLASS}>
          <TableRow>
            <TableHead>Feature</TableHead>
            <TableHead>Has it</TableHead>
            <TableHead className="text-right">This user</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {flags.map((flag) => {
            return (
              <TableRow key={flag.name}>
                <TableCell className="text-sm font-medium">{flag.label}</TableCell>
                <TableCell>
                  {flag.everyone ? (
                    <Badge variant="secondary" className="font-normal">
                      Yes, on for everyone
                    </Badge>
                  ) : flag.enabled ? (
                    <Badge variant="secondary" className="font-normal">
                      Yes
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="font-normal text-muted-foreground">
                      No
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <Switch
                    checked={flag.enabled}
                    onCheckedChange={(checked) => {
                      return setFlag(flag.name, checked);
                    }}
                    aria-label={`${flag.label} for this user`}
                  />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </DetailSection>
  );
}
