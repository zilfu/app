import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  BarChart3Icon,
  CheckCircle2Icon,
  ChevronsUpDownIcon,
  FileTextIcon,
  InboxIcon,
  LifeBuoyIcon,
  LinkIcon,
  SettingsIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { Avatar, AvatarFallback } from "../../src/components/avatar";
import { NavAction, NavBadge, NavItem, NavList, NavListItem } from "../../src/components/nav";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "../../src/components/sidebar";

const meta = {
  title: "Layout/Sidebar",
  component: Sidebar,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The shell around the app's main navigation: it holds the open state, toggles with ⌘B, slides in as a sheet below 768px and remembers its state in a cookie. It has a header, content and footer; fill the rows with Nav.",
      },
      story: { inline: false, height: "520px" },
    },
  },
  argTypes: {
    className: { control: false },
  },
} satisfies Meta<typeof Sidebar>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A flat 48px row, the shape of the workspace switcher and the user menu. */
const switcherRow =
  "flex h-12 w-full cursor-pointer items-center gap-2.5 rounded-lg px-1.5 text-left text-sm outline-none transition-colors hover:bg-sidebar-accent focus-visible:shadow-[var(--focus-in)]";

export const Default: Story = {
  render: () => {
    return (
      <SidebarProvider className="min-h-[520px]">
        <Sidebar collapsible="offcanvas">
          <SidebarHeader>
            <button type="button" className={switcherRow}>
              <span className="size-8 font-semibold flex shrink-0 items-center justify-center rounded-lg border bg-sidebar-accent text-sidebar-foreground/80">
                A
              </span>
              <span className="min-w-0 flex flex-1 flex-col">
                <span className="truncate eyebrow text-muted-foreground">Acme Inc</span>
                <span className="leading-5 font-semibold truncate">Acme Studio</span>
              </span>
              <ChevronsUpDownIcon className="size-3.5 shrink-0 text-muted-foreground" />
            </button>
          </SidebarHeader>
          <SidebarContent className="px-2">
            <nav aria-label="Workspace menu">
              <NavList>
                <NavListItem>
                  <NavItem href="#" active>
                    <FileTextIcon />
                    Posts
                  </NavItem>
                  <NavAction
                    aria-label="Review posts that failed to publish"
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <TriangleAlertIcon />
                  </NavAction>
                </NavListItem>
                <NavListItem>
                  <NavItem href="#" aria-label="Approvals — 4 waiting">
                    <CheckCircle2Icon />
                    Approvals
                    <NavBadge>4</NavBadge>
                  </NavItem>
                </NavListItem>
                <NavListItem>
                  <NavItem href="#" aria-label="Inbox — 14 waiting on a reply">
                    <InboxIcon />
                    Inbox
                    <NavBadge>14</NavBadge>
                  </NavItem>
                </NavListItem>
                <NavListItem>
                  <NavItem href="#">
                    <BarChart3Icon />
                    Analytics
                  </NavItem>
                </NavListItem>
                <NavListItem>
                  <NavItem href="#">
                    <LinkIcon />
                    Link in Bio
                  </NavItem>
                </NavListItem>
                <NavListItem>
                  <NavItem href="#">
                    <SettingsIcon />
                    Settings
                  </NavItem>
                </NavListItem>
              </NavList>
            </nav>
          </SidebarContent>
          <SidebarFooter>
            <NavList>
              <NavListItem>
                <NavItem asChild>
                  <button type="button">
                    <LifeBuoyIcon />
                    Help &amp; Support
                  </button>
                </NavItem>
              </NavListItem>
            </NavList>
            <button type="button" className={switcherRow}>
              <Avatar>
                <AvatarFallback>TU</AvatarFallback>
              </Avatar>
              <span className="leading-tight grid flex-1">
                <span className="font-semibold truncate">Test User</span>
                <span className="text-xs truncate text-muted-foreground">test@example.test</span>
              </span>
              <ChevronsUpDownIcon className="size-3.5 shrink-0 text-muted-foreground" />
            </button>
          </SidebarFooter>
        </Sidebar>
        <SidebarInset>
          <header className="gap-2 px-4 py-3 flex items-center border-b">
            <SidebarTrigger />
            <span className="text-sm font-medium">Posts</span>
          </header>
          <div className="p-4 text-sm text-muted-foreground">
            The page. Press ⌘B or the button to hide and show the sidebar.
          </div>
        </SidebarInset>
      </SidebarProvider>
    );
  },
};
