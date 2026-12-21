import type { Meta, StoryObj } from "@storybook/react-vite";
import { ChevronDownIcon } from "lucide-react";
import { Button } from "../../src/components/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "../../src/components/collapsible";

const meta = {
  title: "Layout/Collapsible",
  component: Collapsible,
  parameters: {
    docs: {
      description: {
        component:
          "Shows and hides one section in place. Use it to tuck away secondary detail, such as advanced post settings, without leaving the page. For several sections at once, stack collapsibles or use tabs.",
      },
    },
  },
  args: { defaultOpen: false, disabled: false },
  argTypes: {
    open: { control: false },
    onOpenChange: { control: false },
    asChild: { control: false },
    className: { control: false },
  },
} satisfies Meta<typeof Collapsible>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => {
    return (
      <Collapsible {...args} className="group/collapsible w-72 gap-2 flex flex-col">
        <CollapsibleTrigger asChild>
          <Button variant="outline" className="justify-between">
            Advanced settings
            <ChevronDownIcon className="transition-transform duration-200 group-data-[state=open]/collapsible:rotate-180 motion-reduce:transition-none" />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="p-4 text-sm shadow-xs rounded-xl border bg-card text-muted-foreground">
          Hidden until the trigger is pressed. Use it for secondary detail that most people skip.
        </CollapsibleContent>
      </Collapsible>
    );
  },
};
