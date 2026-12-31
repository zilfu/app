import type { ReactNode } from "react";

/** The top of the import pages, like the one of the posts. */
export function CsvImportHeader({
  title,
  children,
}: {
  title: ReactNode;
  /** The tabs and the actions. */
  children: ReactNode;
}) {
  return (
    <header className="flex shrink-0 flex-col gap-4 px-6 pt-5 pb-4">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="hidden text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase md:block">
          Import posts
        </h1>
        <p className="truncate text-2xl font-semibold tracking-tight">{title}</p>
      </div>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </header>
  );
}
