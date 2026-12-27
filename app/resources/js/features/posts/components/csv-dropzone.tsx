import { FileSpreadsheetIcon } from "lucide-react";
import { useRef, useState } from "react";
import { cn } from "@/shared/lib/utils";
import { exampleCsv } from "../domain/csv-example";

function downloadExample() {
  const url = URL.createObjectURL(new Blob([exampleCsv(new Date())], { type: "text/csv" }));
  const link = document.createElement("a");

  link.href = url;
  link.download = "zilfu-example.csv";
  link.click();
  URL.revokeObjectURL(url);
}

/** Where a CSV file is dropped or chosen. */
export function CsvDropzone({
  error,
  onFile,
}: {
  error: string | null;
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
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={() => {
          return input.current?.click();
        }}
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
        aria-describedby={error ? "csv-file-error" : undefined}
        className={cn(
          "flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-foreground/20 bg-card px-6 py-12 text-center text-sm transition-colors outline-none hover:border-foreground/40 focus-visible:border-ring focus-visible:shadow-[var(--focus-in)]",
          dragOver && "border-primary bg-primary/5",
        )}
      >
        <FileSpreadsheetIcon className="size-7 text-muted-foreground" />
        <span className="font-medium">Drop a CSV file here, or click to choose one</span>
        <span className="max-w-md text-muted-foreground">
          Use an export from Hootsuite, Metricool or another tool, or your own spreadsheet saved as
          CSV.
        </span>
      </button>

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

      {error && (
        <p id="csv-file-error" role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <p className="text-sm text-muted-foreground">
        Starting from scratch?{" "}
        <button
          type="button"
          onClick={downloadExample}
          className="cursor-pointer text-primary hover:underline"
        >
          Download an example
        </button>{" "}
        or{" "}
        <a
          href="https://zilfu.app/docs/import-posts"
          target="_blank"
          rel="noreferrer"
          className="text-primary hover:underline"
        >
          read how it works
        </a>
        .
      </p>
    </div>
  );
}
