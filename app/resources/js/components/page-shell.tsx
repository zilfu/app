import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";

/**
 * A card that fills the page and scrolls on its own.
 *
 * `3rem` is the height of MobileBar.
 */
const CARD_VARIANT = {
  root: "-mx-4 -mb-4 h-[calc(100svh-var(--app-banner-h,0px)-3rem)] min-h-0 overflow-hidden bg-sidebar md:absolute md:inset-y-0 md:right-0 md:left-0 md:mx-0 md:mb-0 md:h-auto",
  header: "mx-0 gap-4 bg-transparent px-5 pt-4 md:pt-4",
  titleContent: "flex-col items-start gap-0.5",
} as const;

/**
 * The frame of a page: its title, actions and tabs.
 *
 * The header spans the full width, and has no bottom padding so that the active tab
 * touches its border.
 */
export function PageShell({
  className,
  variant = "default",
  title,
  description,
  actions,
  tabs,
  divider,
  headerClassName,
  titleContentClassName,
  children,
}: {
  className?: string;
  /** Whether the page is a card or fills the width. */
  variant?: "default" | "card";
  title?: string;
  description?: string;
  actions?: ReactNode;
  tabs?: ReactNode;
  divider?: boolean;
  headerClassName?: string;
  titleContentClassName?: string;
  children: ReactNode;
}) {
  const card = variant === "card";

  return (
    <div data-shell={variant} className={cn("flex flex-col", card && CARD_VARIANT.root, className)}>
      {(title || actions || tabs) && (
        <div
          className={cn(
            "-mx-4 flex flex-col gap-4 bg-background px-4 pt-4 md:pt-6",
            card && CARD_VARIANT.header,
            (divider ?? !card) && "border-b",
            headerClassName,
          )}
        >
          {(title || actions) && (
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-end md:justify-between">
              {/* The bar above already shows the title on small screens. */}
              {title && (
                <div
                  className={cn(
                    "hidden items-baseline gap-3 md:flex",
                    card && CARD_VARIANT.titleContent,
                    titleContentClassName,
                  )}
                >
                  <h1 className="shrink-0 text-lg font-medium">{title}</h1>
                  {description && <p className="text-sm text-muted-foreground">{description}</p>}
                </div>
              )}
              {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
            </div>
          )}

          {tabs && (
            <div className="mx-auto flex w-full max-w-6xl items-end justify-between gap-3">
              {tabs}
            </div>
          )}
        </div>
      )}

      {children}
    </div>
  );
}

/**
 * The scroll area of a page that scrolls its own body.
 *
 * Both edges reserve room for the scrollbar, which keeps a centered column in line with
 * the header.
 */
export const PAGE_SHELL_SCROLLER =
  "min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain [scrollbar-gutter:stable_both-edges]";

/**
 * The same for a body that starts at the left edge, where only the right one may reserve
 * room.
 */
export const PAGE_SHELL_FLUSH_SCROLLER =
  "min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain [scrollbar-gutter:stable]";

/** The content of a page that doesn't scroll its own body. */
export function PageShellBody({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("mx-auto flex w-full max-w-6xl flex-col gap-6 pt-6 pb-12", className)}>
      {children}
    </div>
  );
}
