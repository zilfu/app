import { FileTextIcon } from "lucide-react";
import { cn } from "@/shared/lib/utils";

/** Stands in for a PDF, which a tile can't show. */
export function DocumentPreview({ name, className }: { name?: string | null; className?: string }) {
  return (
    <span
      className={cn(
        "flex size-full flex-col items-center justify-center gap-1 bg-muted p-1.5 text-muted-foreground",
        className,
      )}
    >
      <FileTextIcon className="size-6 shrink-0" />
      <span className="max-w-full truncate text-2xs">{name || "PDF"}</span>
    </span>
  );
}
