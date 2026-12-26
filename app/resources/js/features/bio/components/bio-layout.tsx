import { NavItem, NavLabel, NavList, NavListItem } from "@zilfu/design/nav";
import type { ReactNode } from "react";
import { PAGE_SHELL_SCROLLER } from "@/components/page-shell";
import { cn } from "@/shared/lib/utils";
import { BIO_SECTIONS, type BioSectionId } from "../domain/sections";

/**
 * The sections of the editor beside the open one, as in the settings, with the page itself
 * on the right.
 *
 * Without room for them, the sections are a row on top and the page is left out.
 */
export function BioLayout({
  section,
  onSelect,
  status,
  preview,
  children,
}: {
  /** The open section. Without one, there is no list of them. */
  section?: BioSectionId;
  onSelect?: (section: BioSectionId) => void;
  /** Whether the page is published, below the sections. */
  status?: ReactNode;
  preview: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="@container -mx-4 md:absolute md:inset-0 md:mx-0">
      <div className="flex flex-col md:h-full @min-[51rem]:flex-row">
        {section && (
          <aside className="flex shrink-0 flex-col border-b border-sidebar-border bg-sidebar @min-[51rem]:w-58 @min-[51rem]:overflow-y-auto @min-[51rem]:border-r @min-[51rem]:border-b-0 @min-[51rem]:px-3 @min-[51rem]:pt-6 @min-[51rem]:pb-4">
            <nav
              aria-label="Link in Bio sections"
              className="relative no-scrollbar flex gap-0.5 overflow-x-auto px-3 pb-2 @min-[51rem]:flex-col @min-[51rem]:gap-5 @min-[51rem]:overflow-visible @min-[51rem]:p-0"
            >
              {BIO_SECTIONS.map((group) => {
                const labelId = `bio-group-${group.label.toLowerCase()}`;

                return (
                  <div key={group.label}>
                    <NavLabel id={labelId} className="sr-only @min-[51rem]:not-sr-only">
                      {group.label}
                    </NavLabel>
                    <NavList aria-labelledby={labelId} className="flex-row @min-[51rem]:flex-col">
                      {group.sections.map(({ id, label, icon: Icon }) => {
                        return (
                          <NavListItem key={id}>
                            <NavItem active={id === section} asChild>
                              <button
                                type="button"
                                onClick={() => {
                                  return onSelect?.(id);
                                }}
                              >
                                <Icon />
                                {label}
                              </button>
                            </NavItem>
                          </NavListItem>
                        );
                      })}
                    </NavList>
                  </div>
                );
              })}
            </nav>
            <div className="order-first px-4 py-3 @min-[51rem]:order-none @min-[51rem]:mt-auto @min-[51rem]:px-2 @min-[51rem]:pt-6 @min-[51rem]:pb-0">
              {status}
            </div>
          </aside>
        )}

        <div className={PAGE_SHELL_SCROLLER}>
          <div className="mx-auto flex w-full max-w-[44rem] flex-col gap-6 px-4 pt-5 pb-12 md:px-7 md:pt-6">
            {children}
          </div>
        </div>

        <aside
          aria-label="Preview"
          className="no-scrollbar hidden w-[21rem] shrink-0 overflow-y-auto overscroll-contain border-l @min-[62rem]:block @min-[72rem]:w-[23.5rem]"
        >
          {preview}
        </aside>
      </div>
    </div>
  );
}

export function BioSectionHeader({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <header className="flex items-end justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-0.5">
        <h1 className="text-lg font-medium">{title}</h1>
        <p className="text-sm text-pretty text-muted-foreground">{description}</p>
      </div>
      {children && <div className="flex shrink-0 items-center gap-3">{children}</div>}
    </header>
  );
}

/** A white panel, whose rows have a line between them. */
export function BioPanel({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={cn("rounded-xl border bg-card", className)}>{children}</section>;
}
