import { Badge } from "@zilfu/design/badge";
import { Switch } from "@zilfu/design/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@zilfu/design/table";
import { DATA_TABLE_HEADER_CLASS } from "@/components/data-table";
import { cn } from "@/shared/lib/utils";
import { PLATFORMS, platformNetwork } from "@/shared/platforms/registry";
import type { BackofficeUserPlatform } from "../types";
import { setPlatform } from "../use-cases/set-platform";
import { DetailSection, SECTION_TABLE_CLASS } from "./detail-section";

/**
 * The social platforms that are off for everyone, to give one to this user.
 *
 * Shows nothing while every platform is on, because then everyone has them all.
 */
export function UserPlatforms({
  userId,
  platforms,
}: {
  userId: number;
  platforms: BackofficeUserPlatform[];
}) {
  if (platforms.length === 0) {
    return null;
  }

  return (
    <DetailSection
      title="Social platforms"
      description="Platforms that are off for everyone, turned on for the spaces this user owns."
    >
      <Table aria-label="Social platforms" className={SECTION_TABLE_CLASS}>
        <TableHeader className={DATA_TABLE_HEADER_CLASS}>
          <TableRow>
            <TableHead>Platform</TableHead>
            <TableHead>Has it</TableHead>
            <TableHead className="text-right">This user</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {PLATFORMS.map((social) => {
            const platform = platforms.find((candidate) => {
              return candidate.id === social.id;
            });

            if (!platform) {
              return null;
            }

            const name = platformNetwork(social);

            return (
              <TableRow key={platform.id}>
                <TableCell>
                  <span className="flex items-center gap-2.5 text-sm font-medium">
                    <social.icon
                      aria-hidden="true"
                      className={cn("size-4 shrink-0", social.color)}
                    />
                    {name}
                  </span>
                </TableCell>
                <TableCell>
                  {platform.enabled ? (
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
                    checked={platform.enabled}
                    onCheckedChange={(checked) => {
                      return setPlatform(platform.id, checked, userId);
                    }}
                    aria-label={`${name} for this user`}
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
