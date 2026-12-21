import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  AtSignIcon,
  BotIcon,
  ClockIcon,
  CodeIcon,
  FileTextIcon,
  InboxIcon,
  WebhookIcon,
} from "lucide-react";
import { NavItem, NavLabel, NavList } from "../../src/components/nav";
import { Specimen, Specimens, Surface } from "../_shared/specimen";

const meta = {
  title: "Layout/Nav",
  component: NavItem,
  parameters: {
    docs: {
      description: {
        component:
          "Rows that move you to another page or section: the app sidebar and the settings rail. Use tabs instead when the options switch panels in one place on the page.",
      },
    },
  },
  argTypes: {
    asChild: { control: false },
    className: { control: false },
  },
} satisfies Meta<typeof NavItem>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Variants: Story = {
  render: () => {
    return (
      <Specimens>
        <Specimen label="Grouped, with labels" className="block">
          <Surface className="p-2 w-fit">
            <nav aria-label="Settings" className="w-52 gap-6 flex flex-col">
              <div>
                <NavLabel id="nav-general">General</NavLabel>
                <NavList aria-labelledby="nav-general">
                  <li>
                    <NavItem href="#" active>
                      <AtSignIcon />
                      Accounts
                    </NavItem>
                  </li>
                  <li>
                    <NavItem href="#">
                      <ClockIcon />
                      Posting times
                    </NavItem>
                  </li>
                </NavList>
              </div>
              <div>
                <NavLabel id="nav-developer">Developer</NavLabel>
                <NavList aria-labelledby="nav-developer">
                  <li>
                    <NavItem href="#">
                      <BotIcon />
                      AI agents
                    </NavItem>
                  </li>
                  <li>
                    <NavItem href="#">
                      <CodeIcon />
                      REST APIs
                    </NavItem>
                  </li>
                  <li>
                    <NavItem href="#">
                      <WebhookIcon />
                      Webhooks
                    </NavItem>
                  </li>
                </NavList>
              </div>
            </nav>
          </Surface>
        </Specimen>
      </Specimens>
    );
  },
};

export const States: Story = {
  render: () => {
    return (
      <Specimens className="w-[16rem]">
        <Specimen
          label="Current page"
          className="p-2 block rounded-xl bg-card ring-1 ring-foreground/10"
        >
          <NavItem href="#" active>
            <FileTextIcon />
            Posts
          </NavItem>
        </Specimen>
        <Specimen
          label="At rest"
          className="p-2 block rounded-xl bg-card ring-1 ring-foreground/10"
        >
          <NavItem href="#">
            <InboxIcon />
            Inbox
          </NavItem>
        </Specimen>
        <Specimen
          label="Without an icon"
          className="p-2 block rounded-xl bg-card ring-1 ring-foreground/10"
        >
          <NavItem href="#">Analytics</NavItem>
        </Specimen>
      </Specimens>
    );
  },
};
