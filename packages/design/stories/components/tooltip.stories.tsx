import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  EyeIcon,
  HashIcon,
  ImageIcon,
  InfoIcon,
  SendIcon,
  SmileIcon,
  SparklesIcon,
} from "lucide-react";
import { Button } from "../../src/components/button";
import { Separator } from "../../src/components/separator";
import { Tooltip, TooltipContent, TooltipItem, TooltipTrigger } from "../../src/components/tooltip";
import { Surface } from "../_shared/specimen";

const meta = {
  title: "Overlays/Tooltip",
  component: Tooltip,
  parameters: {
    docs: {
      description: {
        component:
          "A short label that names a control, most often an icon-only button. It shows on hover and keyboard focus and is never interactive. Pass `rich` with `TooltipItem` for a few lines of explanation; anything longer or clickable belongs in a `Popover`.",
      },
    },
  },
  argTypes: {
    open: { control: false },
    defaultOpen: { control: false },
    onOpenChange: { control: false },
    children: { control: false },
  },
} satisfies Meta<typeof Tooltip>;

export default meta;

type Story = StoryObj<typeof meta>;

function Kbd({ children }: { children: string }) {
  return (
    <kbd
      data-slot="kbd"
      className="h-5 min-w-5 px-1 inline-flex items-center justify-center rounded-sm bg-background/15 font-sans text-[11px] text-background"
    >
      {children}
    </kbd>
  );
}

const tools = [
  { label: "Add photo or video", icon: ImageIcon },
  { label: "Add emoji", icon: SmileIcon },
  { label: "Add hashtags", icon: HashIcon },
  { label: "Rewrite with AI", icon: SparklesIcon },
];

export const Default: Story = {
  name: "Icon toolbar",
  parameters: { docs: { story: { inline: false, height: "220px" } } },
  render: () => {
    return (
      <div className="pt-10">
        <div className="gap-1 p-1 shadow-xs flex items-center rounded-xl bg-card ring-1 ring-foreground/10">
          {tools.map(({ label, icon: Icon }, index) => {
            return (
              <Tooltip key={label} defaultOpen={index === 0 ? true : undefined}>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label={label}>
                    <Icon />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{label}</TooltipContent>
              </Tooltip>
            );
          })}
          <Separator orientation="vertical" className="mx-1 my-1.5" />
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Preview">
                <EyeIcon />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Preview</TooltipContent>
          </Tooltip>
        </div>
      </div>
    );
  },
};

export const WithShortcut: Story = {
  name: "With shortcut",
  parameters: { docs: { story: { inline: false, height: "200px" } } },
  render: () => {
    return (
      <div className="pt-10">
        <Tooltip defaultOpen>
          <TooltipTrigger asChild>
            <Button aria-label="Publish now" size="icon">
              <SendIcon />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            Publish now
            <Kbd>⌘</Kbd>
            <Kbd>↵</Kbd>
          </TooltipContent>
        </Tooltip>
      </div>
    );
  },
};

export const Sides: Story = {
  parameters: { docs: { story: { inline: false, height: "300px" } } },
  render: () => {
    return (
      <div className="gap-16 px-32 py-16 flex items-center">
        {(["left", "top", "bottom", "right"] as const).map((side) => {
          return (
            <Tooltip key={side} defaultOpen>
              <TooltipTrigger asChild>
                <Button variant="outline" className="capitalize">
                  {side}
                </Button>
              </TooltipTrigger>
              <TooltipContent side={side}>Schedule for later</TooltipContent>
            </Tooltip>
          );
        })}
      </div>
    );
  },
};

export const Rich: Story = {
  name: "Rich, with items",
  parameters: {
    docs: {
      description: {
        story:
          "`rich` turns the label into a left-aligned column. Each `TooltipItem` pairs a brighter term with its explanation.",
      },
      story: { inline: false, height: "340px" },
    },
  },
  render: () => {
    return (
      <Surface className="w-80 gap-3 py-4 flex items-center justify-between">
        <div className="gap-1.5 flex items-center">
          <span className="font-medium">Post status</span>
          <Tooltip defaultOpen>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="About post statuses">
                <InfoIcon className="text-muted-foreground" />
              </Button>
            </TooltipTrigger>
            <TooltipContent rich side="right" align="start">
              <TooltipItem term="Draft">Only you and editors can see it.</TooltipItem>
              <TooltipItem term="In review">Waiting for an approver to sign off.</TooltipItem>
              <TooltipItem term="Scheduled">Approved and queued for its slot.</TooltipItem>
            </TooltipContent>
          </Tooltip>
        </div>
        <span className="text-muted-foreground">In review</span>
      </Surface>
    );
  },
};
