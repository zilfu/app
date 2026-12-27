import { Link, usePoll } from "@inertiajs/react";
import { Button } from "@zilfu/design/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@zilfu/design/card";
import { useEffect } from "react";
import { PageShell, PageShellBody } from "@/components/page-shell";
import { useUndoCsvImport } from "@/features/posts";
import type { CsvImportNote, CsvImportSummary } from "@/features/posts";
import { AppLayout } from "@/layouts/app-layout";
import { usePermissions } from "@/shared/hooks/use-permissions";
import type { Space } from "@/shared/types";

interface Props {
  space: Space;
  import: CsvImportSummary;
  notes: CsvImportNote[];
}

function headline({ finished, total, imported }: CsvImportSummary): string {
  if (!finished) {
    return `Importing ${total === 1 ? "1 post" : `${total} posts`}…`;
  }

  return imported === 1 ? "1 post imported" : `${imported} posts imported`;
}

function ImportResult({ space, import: summary, notes }: Props) {
  const { canDelete } = usePermissions();
  const { undo } = useUndoCsvImport(space.id);
  const done = summary.imported + summary.failed;

  const { stop } = usePoll(2_000, { only: ["import", "notes"] }, { autoStart: !summary.finished });

  useEffect(() => {
    if (summary.finished) {
      stop();
    }
  }, [summary.finished, stop]);

  return (
    <PageShell title="Import posts" description={summary.file_name ?? undefined}>
      <PageShellBody className="max-w-3xl">
        <Card>
          <CardHeader>
            <CardTitle aria-live="polite">{headline(summary)}</CardTitle>
            <CardDescription>
              {summary.finished
                ? summary.imported > 0
                  ? "Posts with a date are in your calendar. The others are in your drafts."
                  : "The reasons are below."
                : "Zilfu copies the images and videos of every post, so this can take a while. You can close this page."}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {!summary.finished && (
              <div className="flex items-center gap-3">
                <div
                  role="progressbar"
                  aria-label="Posts done"
                  aria-valuemin={0}
                  aria-valuemax={summary.total}
                  aria-valuenow={done}
                  className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
                >
                  <div
                    className="h-full rounded-full bg-primary transition-[width]"
                    style={{ width: `${(done / Math.max(1, summary.total)) * 100}%` }}
                  />
                </div>
                <span className="text-sm text-muted-foreground tabular-nums">
                  {done} of {summary.total}
                </span>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <Button asChild>
                <Link href="/posts">Open the calendar</Link>
              </Button>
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
            </div>
          </CardContent>
        </Card>

        {notes.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>
                {summary.failed === 0
                  ? "Saved as drafts"
                  : summary.failed === 1
                    ? "1 post was not imported"
                    : `${summary.failed} posts were not imported`}
              </CardTitle>
              <CardDescription>
                {summary.failed === 0
                  ? "Give them a new time to publish them."
                  : "Fix this in your file and import it again. The posts that are already in Zilfu are left out."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="flex flex-col divide-y">
                {notes.map((note) => {
                  return (
                    <li key={note.id} className="flex gap-3 py-2.5 first:pt-0 last:pb-0">
                      <span className="w-14 shrink-0 text-muted-foreground tabular-nums">
                        Row {note.line}
                      </span>
                      <div className="min-w-0">
                        <p>{note.message}</p>
                        {note.content && (
                          <p className="truncate text-muted-foreground">{note.content}</p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>
        )}
      </PageShellBody>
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
