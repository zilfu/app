import { Link } from "@inertiajs/react";
import { Button } from "@zilfu/design/button";
import { useSidebar } from "@zilfu/design/sidebar";
import { ChevronLeftIcon, PanelLeftIcon } from "lucide-react";

/**
 * The shell's bar below `md`, where the sidebar becomes a sheet and this is the
 * only way to open it.
 *
 * Opening the sidebar is its whole job, so the bar is a single button — the icon
 * and the page's name in one tap target — rather than a full-width band with a
 * divider between the two. It carries no background of its own: it takes the
 * colour of whatever surface sits under it (the inset switches to the card's
 * colour when a card page is showing), so it reads as the top of the page
 * rather than as a strip of chrome above it.
 *
 * Its `h-12` (3rem) is mirrored in PageShell's card variant, which subtracts
 * it from the viewport to size itself.
 *
 * A page one level down gives `back`, and the button leads there instead: the
 * page it returns to has the sidebar's button.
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
