import { Link, router } from "@inertiajs/react";
import { NavItem, NavList, NavListItem } from "@zilfu/design/nav";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  useSidebar,
} from "@zilfu/design/sidebar";
import {
  ArrowLeftIcon,
  FileTextIcon,
  FlagIcon,
  Share2Icon,
  ShieldIcon,
  UsersIcon,
  WebhookIcon,
} from "lucide-react";
import { useEffect } from "react";
import { NavMain } from "@/components/sidebar/nav-main";
import type { NavGroup } from "@/components/sidebar/nav-main";

/**
 * The pages of the backoffice.
 *
 * Organizations and spaces are opened from a user, so they highlight the Users row.
 */
const groups: NavGroup[] = [
  {
    label: "Customers",
    items: [
      {
        title: "Users",
        url: "/backoffice/users",
        icon: UsersIcon,
        matchPrefix: true,
        alsoActiveUnder: ["/backoffice/organizations", "/backoffice/spaces"],
      },
      { title: "Posts", url: "/backoffice/posts", icon: FileTextIcon },
    ],
  },
  {
    label: "System",
    items: [
      { title: "Webhooks", url: "/backoffice/webhooks", icon: WebhookIcon },
      { title: "Feature flags", url: "/backoffice/flags", icon: FlagIcon },
      { title: "Social platforms", url: "/backoffice/platforms", icon: Share2Icon },
    ],
  },
];

/** The navigation of the backoffice. */
export function BackofficeSidebar({ className, ...props }: React.ComponentProps<typeof Sidebar>) {
  const { setOpenMobile } = useSidebar();

  useEffect(() => {
    return router.on("navigate", () => {
      return setOpenMobile(false);
    });
  }, [setOpenMobile]);

  return (
    <Sidebar collapsible="offcanvas" variant="floating" className={className} {...props}>
      {/* Scrolls the pages instead of covering the footer when the window is short. */}
      <SidebarContent className="gap-0 pt-2">
        <SidebarHeader asChild className="h-12 shrink-0 flex-row items-center">
          <header>
            <div className="flex h-12 w-full min-w-0 items-center gap-2.5 rounded-lg pr-2 pl-1.5">
              <span
                aria-hidden="true"
                className="flex size-8 shrink-0 items-center justify-center rounded-lg border bg-sidebar-accent text-sidebar-foreground/80"
              >
                <ShieldIcon className="size-4" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col text-left">
                <span className="truncate eyebrow text-muted-foreground">Zilfu</span>
                <span className="truncate text-sm leading-5 font-semibold">Backoffice</span>
              </span>
            </div>
          </header>
        </SidebarHeader>
        <section className="shrink-0 border-b border-sidebar-border py-4">
          <nav aria-label="Backoffice" className="flex flex-col gap-5">
            <NavMain groups={groups} />
          </nav>
        </section>
      </SidebarContent>
      <SidebarFooter className="shrink-0 p-2 pt-2">
        <NavList>
          <NavListItem>
            <NavItem asChild>
              <Link href="/dashboard">
                <ArrowLeftIcon />
                <span>Back to app</span>
              </Link>
            </NavItem>
          </NavListItem>
        </NavList>
      </SidebarFooter>
    </Sidebar>
  );
}
