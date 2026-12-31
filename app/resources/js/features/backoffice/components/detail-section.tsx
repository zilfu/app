import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";

/** For a table that fills a section, in line with the section's title. */
export const SECTION_TABLE_CLASS =
  "[&_td]:py-2.5 [&_th]:h-9 [&_thead]:bg-muted/50 [&_td:first-child]:pl-5 [&_th:first-child]:pl-5 [&_td:last-child]:pr-5 [&_th:last-child]:pr-5";

/** A section of a page, as a card. `empty` replaces its content. */
export function DetailSection({
  title,
  description,
  action,
  empty,
  padded = false,
  className,
  children,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  empty?: string | false;
  /** For anything but a table, which reaches the edges of the card. */
  padded?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col overflow-hidden rounded-xl bg-card shadow-xs ring-1 ring-foreground/10",
        className,
      )}
    >
      <div className="flex flex-wrap items-end justify-between gap-2 border-b px-5 py-3.5">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-sm font-semibold">{title}</h2>
          {description && <p className="text-xs text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
      {empty ? (
        <p className="px-5 py-8 text-center text-sm text-muted-foreground">{empty}</p>
      ) : (
        <div className={cn("min-w-0 overflow-x-auto", padded && "p-5")}>{children}</div>
      )}
    </section>
  );
}
