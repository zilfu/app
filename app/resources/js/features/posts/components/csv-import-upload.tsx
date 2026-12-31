import { Link } from "@inertiajs/react";
import { Button } from "@zilfu/design/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@zilfu/design/empty";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@zilfu/design/table";
import { BookOpenIcon, DownloadIcon, FileSpreadsheetIcon } from "lucide-react";
import { useRef, useState } from "react";
import { DATA_TABLE_CLASS, DATA_TABLE_HEADER_CLASS, EDGE_TO_EDGE } from "@/components/data-table";
import { PAGE_SHELL_FLUSH_SCROLLER } from "@/components/page-shell";
import { formatDateTime } from "@/shared/lib/dates";
import { cn } from "@/shared/lib/utils";
import { exampleCsv } from "../domain/csv-example";
import type { CsvImportSummary } from "../types";
import { CsvImportHeader } from "./csv-import-header";
import { CsvImportStatus } from "./csv-import-status";

function downloadExample() {
  const url = URL.createObjectURL(new Blob([exampleCsv(new Date())], { type: "text/csv" }));
  const link = document.createElement("a");

  link.href = url;
  link.download = "zilfu-example.csv";
  link.click();
  URL.revokeObjectURL(url);
}

/** Where a CSV file is dropped or chosen, with the imports before it. */
export function CsvImportUpload({
  error,
  recent,
  onFile,
}: {
  error: string | null;
  recent: CsvImportSummary[];
  onFile: (file: File) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const take = (files: FileList | null) => {
    if (files?.[0]) {
      onFile(files[0]);
    }
  };

  return (
    <>
      <CsvImportHeader title="Bring your planned posts">
        <p className="text-sm text-muted-foreground">
          From another tool or a spreadsheet, with their images and videos.
        </p>
        <div className="flex shrink-0 items-center gap-2 sm:ml-auto">
          <Button variant="outline" asChild>
            <a href="https://zilfu.app/docs/import-posts" target="_blank" rel="noreferrer">
              <BookOpenIcon className="size-3.5" />
              How it works
            </a>
          </Button>
          <Button variant="outline" onClick={downloadExample}>
            <DownloadIcon className="size-3.5" />
            Example file
          </Button>
        </div>
      </CsvImportHeader>

      <div className={cn(PAGE_SHELL_FLUSH_SCROLLER, EDGE_TO_EDGE, "flex flex-col gap-8 pb-6")}>
        <div className={cn("flex flex-col pt-2", recent.length === 0 && "flex-1")}>
          <Empty
            onDragOver={(event) => {
              event.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => {
              return setDragOver(false);
            }}
            onDrop={(event) => {
              event.preventDefault();
              setDragOver(false);
              take(event.dataTransfer.files);
            }}
            className={cn(
              "border bg-muted/50 py-16 transition-colors",
              dragOver && "border-primary bg-primary/5",
            )}
          >
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <FileSpreadsheetIcon />
              </EmptyMedia>
              <EmptyTitle>Drop your CSV file here</EmptyTitle>
              <EmptyDescription>
                Export your calendar from Hootsuite, Metricool or another tool, or save your
                spreadsheet as CSV.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button
                onClick={() => {
                  return input.current?.click();
                }}
              >
                Choose a file
              </Button>
              {error && (
                <p role="alert" className="text-destructive">
                  {error}
                </p>
              )}
            </EmptyContent>
          </Empty>
          <input
            ref={input}
            type="file"
            accept=".csv,.tsv,.txt,text/csv"
            aria-label="CSV file"
            className="hidden"
            onChange={(event) => {
              take(event.target.files);
              // So that the same file can be chosen again after a change.
              event.target.value = "";
            }}
          />
        </div>

        {recent.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="px-6 text-base font-semibold">Recent imports</h2>
            <Table className={cn("min-w-[36rem]", DATA_TABLE_CLASS)}>
              <TableHeader className={DATA_TABLE_HEADER_CLASS}>
                <TableRow>
                  <TableHead>File</TableHead>
                  <TableHead className="w-24">Posts</TableHead>
                  <TableHead className="w-48">Imported at</TableHead>
                  <TableHead className="w-48">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recent.map((summary) => {
                  return (
                    <TableRow key={summary.id}>
                      <TableCell className="truncate">
                        <Link
                          href={`/posts/import/${summary.id}`}
                          className="font-medium underline-offset-4 hover:underline"
                        >
                          {summary.file_name ?? "CSV file"}
                        </Link>
                      </TableCell>
                      <TableCell className="text-muted-foreground tabular-nums">
                        {summary.imported}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatDateTime(summary.created_at)}
                      </TableCell>
                      <TableCell>
                        <CsvImportStatus summary={summary} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </section>
        )}
      </div>
    </>
  );
}
