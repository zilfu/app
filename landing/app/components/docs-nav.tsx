import { cn } from "@zilfu/design/utils";
import { ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import type { getDocsNavigation } from "~/lib/docs.server";

type DocsSections = ReturnType<typeof getDocsNavigation>;
type Heading = { id: string; title: string; level: number };

function DocsNavList({
  sections,
  current,
  variant,
}: {
  sections: DocsSections;
  current: string;
  variant: "rail" | "disclosure";
}) {
  return (
    <div className={cn("grid gap-6", variant === "disclosure" && "px-3 pt-2 pb-4")}>
      {sections.map((section) => {
        return (
          <div key={section.title}>
            <p className="px-3 pb-1.5 font-medium tight text-ink">{section.title}</p>
            <ul className="grid list-none gap-0.5">
              {section.pages.map((page) => {
                const active = page.slug === current;

                return (
                  <li key={page.slug}>
                    <a
                      href={page.href}
                      className="flex min-h-9 items-center rounded-full px-3 py-1.5 text-[0.9375rem] leading-snug text-slate transition-colors hover:bg-mist hover:text-ink data-active:bg-frost data-active:font-medium data-active:text-deep max-lg:min-h-11"
                      data-active={active || undefined}
                      aria-current={active ? "page" : undefined}
                    >
                      {page.title}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

/** The docs' navigation: a disclosure on small screens, and a sidebar on large ones. */
export function DocsSidebar({
  sections,
  current,
  currentTitle,
}: {
  sections: DocsSections;
  current: string;
  currentTitle: string;
}) {
  return (
    <nav
      className="no-scrollbar min-w-0 lg:sticky lg:top-28 lg:max-h-[calc(100svh-8rem)] lg:overflow-y-auto"
      aria-label="Documentation"
    >
      <details className="group rounded-3xl bg-mist lg:hidden">
        <summary className="flex h-14 cursor-pointer list-none items-center gap-2 px-6 tight select-none [&::-webkit-details-marker]:hidden">
          <span className="text-slate">Docs</span>
          <span className="min-w-0 flex-1 truncate font-medium">{currentTitle}</span>
          <ChevronRight
            className="size-5 shrink-0 text-azure transition-transform group-open:rotate-90 motion-reduce:transition-none"
            aria-hidden
          />
        </summary>
        <DocsNavList sections={sections} current={current} variant="disclosure" />
      </details>
      <div className="hidden lg:block">
        <DocsNavList sections={sections} current={current} variant="rail" />
      </div>
    </nav>
  );
}

/** The headings of a page. `children` stay below them while the page scrolls. */
export function DocsToc({ toc, children }: { toc: Heading[]; children?: React.ReactNode }) {
  const [activeId, setActiveId] = useState(toc[0]?.id);

  useEffect(() => {
    const headings = toc
      .map((heading) => {
        return document.getElementById(heading.id);
      })
      .filter((element) => {
        return element !== null;
      });

    // The last heading above the top of the page is active, however short its section is.
    const update = () => {
      const passed = headings.filter((element) => {
        return element.getBoundingClientRect().top <= 120;
      });

      setActiveId((passed.at(-1) ?? headings[0])?.id);
    };

    update();
    window.addEventListener("scroll", update, { passive: true });

    return () => {
      window.removeEventListener("scroll", update);
    };
  }, [toc]);

  if (toc.length === 0 && !children) {
    return null;
  }

  return (
    <aside className="sticky top-28 hidden max-h-[calc(100svh-8rem)] flex-col gap-8 xl:flex">
      {toc.length > 0 && (
        <nav className="no-scrollbar min-h-0 overflow-y-auto" aria-label="On this page">
          <p className="px-3 pb-1.5 font-medium tight">On this page</p>
          <ul className="grid list-none">
            {toc.map((heading) => {
              return (
                <li key={heading.id}>
                  <a
                    href={`#${heading.id}`}
                    className={cn(
                      "block py-1 text-[0.9375rem] leading-snug text-slate transition-colors hover:text-ink data-active:font-medium data-active:text-azure",
                      heading.level === 3 ? "pl-7" : "pl-3",
                    )}
                    data-active={heading.id === activeId || undefined}
                  >
                    {heading.title}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
      {children}
    </aside>
  );
}
