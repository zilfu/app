import { Link, usePoll } from "@inertiajs/react";
import { Button } from "@zilfu/design/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@zilfu/design/empty";
import { CircleCheckIcon, Loader2Icon } from "lucide-react";
import { useEffect } from "react";
import { EDGE_TO_EDGE } from "@/components/data-table";
import { PAGE_SHELL_FLUSH_SCROLLER, PageShell } from "@/components/page-shell";
import { CsvImportHeader, CsvNotesTable, useUndoCsvImport } from "@/features/posts";
import type { CsvImportNote, CsvImportSummary } from "@/features/posts";
import { AppLayout } from "@/layouts/app-layout";
import { usePermissions } from "@/shared/hooks/use-permissions";
import { cn } from "@/shared/lib/utils";
import type { Space } from "@/shared/types";

interface Props {
  space: Space;
  import: CsvImportSummary;
  notes: CsvImportNote[];
}

/** What the rows below have in common. */
function notesTitle({ failed }: CsvImportSummary): string {
  if (failed === 0) {
    return "Saved as drafts, because their time passed";
  }

  return failed === 1 ? "1 post was not imported" : `${failed} posts were not imported`;
}

function ImportResult({ space, import: summary, notes }: Props) {
  const { canDelete } = usePermissions();
  const { undo } = useUndoCsvImport(space.id);
  const { finished, total, imported, failed } = summary;
  const done = imported + failed;

  const { stop } = usePoll(2_000, { only: ["import", "notes"] }, { autoStart: !finished });

  useEffect(() => {
    if (finished) {
      stop();
    }
  }, [finished, stop]);

  return (
    <PageShell variant="card">
      <CsvImportHeader
        title={
          <span aria-live="polite">
            <span className="tabular-nums">{(finished ? imported : done).toLocaleString()}</span>{" "}
            <span className="text-muted-foreground">
              {finished
                ? imported === 1
                  ? "post imported"
                  : "posts imported"
                : `of ${total.toLocaleString()} done`}
            </span>
          </span>
        }
      >
        <p className="truncate text-sm text-muted-foreground">{summary.file_name ?? "CSV file"}</p>
        <div className="flex shrink-0 items-center gap-2 sm:ml-auto">
          {canDelete && (
            <Button
              variant="outline"
              onClick={() => {
                void undo(summary.id);
              }}
            >
              Undo import
            </Button>
          )}
          <Button asChild>
            <Link href="/posts">Open the calendar</Link>
          </Button>
        </div>
        {!finished && (
          <div
            role="progressbar"
            aria-label="Posts done"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={done}
            className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full rounded-full bg-primary transition-[width]"
              style={{ width: `${(done / Math.max(1, total)) * 100}%` }}
            />
          </div>
        )}
      </CsvImportHeader>

      <div className={cn(PAGE_SHELL_FLUSH_SCROLLER, EDGE_TO_EDGE, "flex flex-col pb-6")}>
        {notes.length > 0 ? (
          <section className="flex flex-col gap-3 pt-2">
            <div className="flex flex-col gap-0.5 px-6">
              <h2 className="text-base font-semibold">{notesTitle(summary)}</h2>
              <p className="text-sm text-muted-foreground">
                {failed === 0
                  ? "Give them a new time to publish them."
                  : "Fix this in your file and import it again. The posts that are already in Zilfu are left out."}
              </p>
            </div>
            <CsvNotesTable
              notes={notes.map(({ line, content, message }) => {
                return { line, text: content, message };
              })}
            />
          </section>
        ) : (
          <Empty className="mt-2 border bg-muted/50">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                {finished ? <CircleCheckIcon /> : <Loader2Icon className="animate-spin" />}
              </EmptyMedia>
              <EmptyTitle>
                {finished ? "Everything is in Zilfu" : "Importing your posts"}
              </EmptyTitle>
              <EmptyDescription>
                {finished
                  ? "Posts with a date are in your calendar. The others are in your drafts."
                  : "Zilfu copies their images and videos, so this can take a while. You can close this page."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </div>
    </PageShell>
  );
}

ImportResult.layout = (page: React.ReactNode) => {
  return (
    <AppLayout title="Import posts" back={{ href: "/posts/import", label: "Import posts" }}>
      {page}
    </AppLayout>
  );
};

export default ImportResult;
