import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";

/** For a table in a tab, in line with the section's title. */
export const SECTION_TABLE_CLASS =
  "[&_td]:py-2 [&_td:first-child]:pl-0 [&_th:first-child]:pl-0 [&_td:last-child]:pr-0 [&_th:last-child]:pr-0";

/** A section of a tab. `empty` replaces its content. */
export function DetailSection({
  title,
  description,
  action,
  empty,
  className,
  children,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  empty?: string | false;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <section className={cn("flex min-w-0 flex-col gap-3", className)}>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-sm font-medium">{title}</h2>
          {description && <p className="text-xs text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
      {empty ? (
        <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
          {empty}
        </p>
      ) : (
        <div className="min-w-0 overflow-x-auto">{children}</div>
      )}
    </section>
  );
}
