import { Badge } from "@zilfu/design/badge";
import { Switch } from "@zilfu/design/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@zilfu/design/table";
import { DATA_TABLE_CLASS, DATA_TABLE_HEADER_CLASS, EDGE_TO_EDGE } from "@/components/data-table";
import { PAGE_SHELL_FLUSH_SCROLLER, PageShell } from "@/components/page-shell";
import { setPlatform } from "@/features/backoffice";
import type { BackofficePlatform } from "@/features/backoffice";
import { BackofficeLayout } from "@/layouts/backoffice-layout";
import { cn } from "@/shared/lib/utils";
import { PLATFORMS, platformNetwork } from "@/shared/platforms/registry";

interface Props {
  platforms: BackofficePlatform[];
}

function StatusBadge({ platform }: { platform: BackofficePlatform }) {
  if (platform.missing_env.length > 0) {
    return <Badge variant="warning">Missing env</Badge>;
  }

  if (!platform.enabled && platform.people > 0) {
    return <Badge variant="secondary">Picked users</Badge>;
  }

  return platform.enabled ? (
    <Badge variant="success">Available</Badge>
  ) : (
    <Badge variant="outline" className="text-muted-foreground">
      Off
    </Badge>
  );
}

function Platforms({ platforms }: Props) {
  const available = platforms.filter((platform) => {
    return platform.enabled && platform.missing_env.length === 0;
  }).length;

  return (
    <PageShell variant="card">
      <header className="flex shrink-0 flex-col gap-1 px-6 pt-5 pb-4">
        <h1 className="hidden text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase md:block">
          Social platforms
        </h1>
        <p className="text-2xl font-semibold tracking-tight">
          <span className="tabular-nums">{available}</span>{" "}
          <span className="text-muted-foreground">of</span>{" "}
          <span className="tabular-nums">{platforms.length}</span>{" "}
          <span className="text-muted-foreground">available</span>
        </p>
      </header>

      <div className={cn(PAGE_SHELL_FLUSH_SCROLLER, EDGE_TO_EDGE, "flex flex-col pb-6")}>
        <div className="min-w-0">
          <Table aria-label="Social platforms" className={cn("min-w-[52rem]", DATA_TABLE_CLASS)}>
            <TableHeader className={DATA_TABLE_HEADER_CLASS}>
              <TableRow>
                <TableHead className="w-48">Platform</TableHead>
                <TableHead className="w-36">Status</TableHead>
                <TableHead>Missing env</TableHead>
                <TableHead
                  className="w-32 text-right"
                  title="Users it was turned on for from their own page"
                >
                  Picked users
                </TableHead>
                <TableHead className="w-28 text-right">Everyone</TableHead>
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
                      <StatusBadge platform={platform} />
                    </TableCell>
                    <TableCell className="font-mono text-xs whitespace-normal text-muted-foreground">
                      {platform.missing_env.length > 0 ? platform.missing_env.join(", ") : "—"}
                    </TableCell>
                    <TableCell className="text-right text-sm text-muted-foreground tabular-nums">
                      {platform.people}
                    </TableCell>
                    <TableCell className="text-right">
                      <Switch
                        checked={platform.enabled}
                        onCheckedChange={(checked) => {
                          return setPlatform(platform.id, checked);
                        }}
                        aria-label={`${name} for everyone`}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </div>
    </PageShell>
  );
}

Platforms.layout = (page: React.ReactNode) => {
  return <BackofficeLayout title="Social Platforms">{page}</BackofficeLayout>;
};

export default Platforms;
