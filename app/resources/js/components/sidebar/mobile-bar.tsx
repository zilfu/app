import { Link } from "@inertiajs/react";
import { Button } from "@zilfu/design/button";
import { useSidebar } from "@zilfu/design/sidebar";
import { ChevronLeftIcon, PanelLeftIcon } from "lucide-react";

/**
 * The bar on small screens, which opens the sidebar, or leads `back` from a nested page.
 *
 * PageShell relies on its height, which is 3rem.
 */
export function MobileBar({
  title,
  back,
}: {
  title?: string;
  back?: { href: string; label: string };
}) {
  const { toggleSidebar } = useSidebar();

  if (back) {
    return (
      <header className="flex h-12 shrink-0 items-center px-3 md:hidden">
        <Button variant="outline" asChild>
          <Link href={back.href}>
            <ChevronLeftIcon data-icon="inline-start" className="text-muted-foreground" />
            {back.label}
          </Link>
        </Button>
      </header>
    );
  }

  return (
    <header className="flex h-12 shrink-0 items-center px-3 md:hidden">
      <Button
        variant="outline"
        data-sidebar="trigger"
        onClick={toggleSidebar}
        className="max-w-full min-w-0"
      >
        <PanelLeftIcon data-icon="inline-start" className="text-muted-foreground" />
        <span className="sr-only">Toggle Sidebar</span>
        {title && <span className="truncate">{title}</span>}
      </Button>
    </header>
  );
}
