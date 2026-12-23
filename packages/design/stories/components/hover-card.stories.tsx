import type { Meta, StoryObj } from "@storybook/react-vite";
import { Avatar, AvatarFallback } from "../../src/components/avatar";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "../../src/components/hover-card";
import { Separator } from "../../src/components/separator";
import { Surface } from "../_shared/specimen";

const meta = {
  title: "Overlays/Hover card",
  component: HoverCard,
  parameters: {
    docs: {
      description: {
        component:
          "A read-only preview of whatever a link or mention points to, shown on hover. It is a convenience for mouse users, so never put the only way to reach something inside it. Use a `Popover` when the content is interactive.",
      },
    },
  },
  argTypes: {
    open: { control: false },
    defaultOpen: { control: false },
    onOpenChange: { control: false },
    children: { control: false },
  },
} satisfies Meta<typeof HoverCard>;

export default meta;

type Story = StoryObj<typeof meta>;

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="gap-0.5 flex flex-col">
      <span className="text-foreground tabular-nums">{value}</span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}

export const Default: Story = {
  name: "Channel",
  parameters: { docs: { story: { inline: false, height: "400px" } } },
  render: () => {
    return (
      <div className="pb-64">
        <Surface className="py-4">
          <p className="text-sm whitespace-nowrap text-muted-foreground">
            Goes out to{" "}
            <HoverCard defaultOpen openDelay={200}>
              <HoverCardTrigger asChild>
                <a
                  href="#northwind"
                  className="text-foreground underline decoration-foreground/25 underline-offset-4 hover:decoration-foreground"
                >
                  @northwind.studio
                </a>
              </HoverCardTrigger>
              <HoverCardContent align="start">
                <div className="gap-3 flex items-start">
                  <Avatar size="lg">
                    <AvatarFallback>NS</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 gap-0.5 flex flex-col">
                    <p className="font-medium text-foreground">Northwind Studio</p>
                    <p className="text-muted-foreground">Instagram business account</p>
                  </div>
                </div>
                <p className="text-muted-foreground">
                  Slow fashion from Lisbon. New drops every season, styled by the people who make
                  them.
                </p>
                <Separator />
                <div className="gap-3 grid grid-cols-3">
                  <Stat value="12.4k" label="Followers" />
                  <Stat value="18" label="Scheduled" />
                  <Stat value="4.2%" label="Engagement" />
                </div>
              </HoverCardContent>
            </HoverCard>{" "}
            on Thu, Apr 9.
          </p>
        </Surface>
      </div>
    );
  },
};
