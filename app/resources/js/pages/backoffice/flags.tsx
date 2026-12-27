import { Switch } from "@zilfu/design/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@zilfu/design/table";
import { DATA_TABLE_CLASS, DATA_TABLE_HEADER_CLASS, EDGE_TO_EDGE } from "@/components/data-table";
import { PAGE_SHELL_FLUSH_SCROLLER, PageShell } from "@/components/page-shell";
import { useSetFlag } from "@/features/backoffice";
import type { BackofficeFlag } from "@/features/backoffice";
import { BackofficeLayout } from "@/layouts/backoffice-layout";
import { cn } from "@/shared/lib/utils";

interface Props {
  flags: BackofficeFlag[];
}

function Flags({ flags }: Props) {
  const { setFlag } = useSetFlag();

  const onForEveryone = flags.filter((flag) => {
    return flag.everyone;
  }).length;

  return (
    <PageShell variant="card">
      <header className="flex shrink-0 flex-col gap-4 px-6 pt-5 pb-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="hidden text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase md:block">
            Feature flags
          </h1>
          <p className="text-2xl font-semibold tracking-tight">
            <span className="tabular-nums">{flags.length}</span>{" "}
            <span className="text-muted-foreground">
              {flags.length === 1 ? "feature," : "features,"}
            </span>{" "}
            <span className="tabular-nums">{onForEveryone}</span>{" "}
            <span className="text-muted-foreground">on for everyone</span>
          </p>
        </div>
      </header>

      <div className={cn(PAGE_SHELL_FLUSH_SCROLLER, EDGE_TO_EDGE, "flex flex-col pb-6")}>
        <div className="min-w-0">
          <Table aria-label="Feature flags" className={DATA_TABLE_CLASS}>
            <TableHeader className={DATA_TABLE_HEADER_CLASS}>
              <TableRow>
                <TableHead>Feature</TableHead>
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
              {flags.map((flag) => {
                return (
                  <TableRow key={flag.name}>
                    <TableCell className="whitespace-normal">
                      <div className="flex min-w-0 flex-col">
                        <span className="text-sm font-medium">{flag.label}</span>
                        <span className="text-xs text-muted-foreground">{flag.description}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right text-sm text-muted-foreground tabular-nums">
                      {flag.people}
                    </TableCell>
                    <TableCell className="text-right">
                      <Switch
                        checked={flag.everyone}
                        onCheckedChange={(checked) => {
                          return setFlag(flag.name, checked);
                        }}
                        aria-label={`${flag.label} for everyone`}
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

Flags.layout = (page: React.ReactNode) => {
  return <BackofficeLayout title="Feature Flags">{page}</BackofficeLayout>;
};

export default Flags;
