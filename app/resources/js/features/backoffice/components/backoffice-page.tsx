import type { ReactNode } from "react";
import { PAGE_SHELL_SCROLLER, PageShell } from "@/components/page-shell";
import { cn } from "@/shared/lib/utils";

/** The width of the content: `full` for wide tables, and narrower for text. */
const WIDTHS = {
  "4xl": "max-w-4xl",
  "6xl": "max-w-6xl",
  full: "max-w-none",
} as const;

/** The frame of every backoffice page. */
export function BackofficePage({
  title,
  description,
  actions,
  width = "6xl",
  children,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  width?: keyof typeof WIDTHS;
  children: ReactNode;
}) {
  return (
    <PageShell
      variant="card"
      title={title}
      description={description}
      actions={actions}
      divider
      headerClassName="pb-4"
    >
      <div className={cn(PAGE_SHELL_SCROLLER, "bg-background px-5")}>
        <div className={cn("mx-auto flex w-full min-w-0 flex-col gap-5 pt-5 pb-6", WIDTHS[width])}>
          {children}
        </div>
      </div>
    </PageShell>
  );
}
