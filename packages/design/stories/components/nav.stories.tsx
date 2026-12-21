import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  AtSignIcon,
  BarChart3Icon,
  BotIcon,
  CheckCircle2Icon,
  ClockIcon,
  CodeIcon,
  FileTextIcon,
  InboxIcon,
  LinkIcon,
  TriangleAlertIcon,
  WebhookIcon,
} from "lucide-react";
import type * as React from "react";
import {
  NavAction,
  NavBadge,
  NavItem,
  NavLabel,
  NavList,
  NavListItem,
} from "../../src/components/nav";
import { cn } from "../../src/lib/utils";
import { Specimen, Specimens, Surface } from "../_shared/specimen";

const meta = {
  title: "Layout/Nav",
  component: NavItem,
  parameters: {
    docs: {
      description: {
        component:
          "Rows that move you to another page or section, in the app sidebar and the settings rail. A row can end in a count (NavBadge) or carry a second target (NavAction). Use tabs instead when the options switch panels in one place on the page.",
      },
    },
  },
  args: {
    active: false,
  },
  argTypes: {
    active: { control: "boolean", description: "The current page. Also sets `aria-current`." },
    asChild: { control: false },
    className: { control: false },
  },
} satisfies Meta<typeof NavItem>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A sidebar-width panel, so every row is shown at the width it is used at. */
function Rail({ className, ...props }: React.ComponentProps<"div">) {
  return <Surface className={cn("w-60 p-2", className)} {...props} />;
}

/** The red shortcut the app puts on Posts when something failed to publish. */
function FailedPostsAction() {
  return (
    <NavAction
      aria-label="Review posts that failed to publish"
      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
    >
      <TriangleAlertIcon />
    </NavAction>
  );
}

export const Playground: Story = {
  render: (args) => {
    return (
      <Rail>
        <NavList>
          <NavListItem>
            <NavItem {...args} href="#">
              <InboxIcon />
              Inbox
            </NavItem>
          </NavListItem>
        </NavList>
      </Rail>
    );
  },
};

export const Variants: Story = {
  render: () => {
    return (
      <Specimens>
        <Specimen label="Sidebar" align="start">
          <Rail>
            <nav aria-label="Workspace menu">
              <NavList>
                <NavListItem>
                  <NavItem href="#" active>
                    <FileTextIcon />
                    Posts
                  </NavItem>
                  <FailedPostsAction />
                </NavListItem>
                <NavListItem>
                  <NavItem href="#" aria-label="Approvals — 4 waiting for review">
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
              </NavList>
            </nav>
          </Rail>
        </Specimen>
        <Specimen label="Grouped, with labels" align="start">
          <Rail>
            <nav aria-label="Settings" className="gap-4 flex flex-col">
              <div>
                <NavLabel id="nav-general">General</NavLabel>
                <NavList aria-labelledby="nav-general">
                  <NavListItem>
                    <NavItem href="#" active>
                      <AtSignIcon />
                      Accounts
                    </NavItem>
                  </NavListItem>
                  <NavListItem>
                    <NavItem href="#">
                      <ClockIcon />
                      Posting times
                    </NavItem>
                  </NavListItem>
                </NavList>
              </div>
              <div>
                <NavLabel id="nav-developer">Developer</NavLabel>
                <NavList aria-labelledby="nav-developer">
                  <NavListItem>
                    <NavItem href="#">
                      <BotIcon />
                      AI agents
                    </NavItem>
                  </NavListItem>
                  <NavListItem>
                    <NavItem href="#">
                      <CodeIcon />
                      REST APIs
                    </NavItem>
                  </NavListItem>
                  <NavListItem>
                    <NavItem href="#">
                      <WebhookIcon />
                      Webhooks
                    </NavItem>
                  </NavListItem>
                </NavList>
              </div>
            </nav>
          </Rail>
        </Specimen>
      </Specimens>
    );
  },
};

export const States: Story = {
  render: () => {
    return (
      <Specimens>
        <Specimen label="At rest">
          <Rail>
            <NavList>
              <NavListItem>
                <NavItem href="#">
                  <BarChart3Icon />
                  Analytics
                </NavItem>
              </NavListItem>
            </NavList>
          </Rail>
        </Specimen>
        <Specimen label="Current page">
          <Rail>
            <NavList>
              <NavListItem>
                <NavItem href="#" active>
                  <BarChart3Icon />
                  Analytics
                </NavItem>
              </NavListItem>
            </NavList>
          </Rail>
        </Specimen>
        <Specimen label="With a count">
          <Rail>
            <NavList>
              <NavListItem>
                <NavItem href="#" aria-label="Inbox — 14 waiting on a reply">
                  <InboxIcon />
                  Inbox
                  <NavBadge>14</NavBadge>
                </NavItem>
              </NavListItem>
              <NavListItem>
                <NavItem href="#" active aria-label="Approvals — 4 waiting for review">
                  <CheckCircle2Icon />
                  Approvals
                  <NavBadge>4</NavBadge>
                </NavItem>
              </NavListItem>
            </NavList>
          </Rail>
        </Specimen>
        <Specimen label="With an action">
          <Rail>
            <NavList>
              <NavListItem>
                <NavItem href="#">
                  <FileTextIcon />
                  Posts
                </NavItem>
                <FailedPostsAction />
              </NavListItem>
            </NavList>
          </Rail>
        </Specimen>
        <Specimen label="Long label">
          <Rail>
            <NavList>
              <NavListItem>
                <NavItem href="#" aria-label="Acme Studio Page — 128 waiting on a reply">
                  <InboxIcon />
                  <span className="truncate">Acme Studio Page conversations</span>
                  <NavBadge>99+</NavBadge>
                </NavItem>
              </NavListItem>
            </NavList>
          </Rail>
        </Specimen>
        <Specimen label="Without an icon">
          <Rail>
            <NavList>
              <NavListItem>
                <NavItem href="#">Billing</NavItem>
              </NavListItem>
            </NavList>
          </Rail>
        </Specimen>
      </Specimens>
    );
  },
};
