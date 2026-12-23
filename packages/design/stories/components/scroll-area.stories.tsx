import type { Meta, StoryObj } from "@storybook/react-vite";
import { ScrollArea } from "../../src/components/scroll-area";

const meta = {
  title: "Layout/Scroll area",
  component: ScrollArea,
  parameters: {
    docs: {
      description: {
        component:
          "A fixed-height region with a slim, themed scrollbar. Use it for lists that live inside a panel, such as a day's queue or a list of channels, so the page itself does not scroll.",
      },
    },
  },
  args: { type: "hover" },
  argTypes: {
    type: { control: "select", options: ["auto", "always", "scroll", "hover"] },
    className: { control: false },
    asChild: { control: false },
  },
} satisfies Meta<typeof ScrollArea>;

export default meta;

type Story = StoryObj<typeof meta>;

const items = Array.from({ length: 30 }, (_, index) => {
  return `Item ${index + 1}`;
});

export const Playground: Story = {
  render: (args) => {
    return (
      <ScrollArea {...args} className="h-64 w-56 shadow-xs rounded-xl border bg-card">
        <ul className="p-2 flex flex-col">
          {items.map((item) => {
            return (
              <li key={item} className="px-2 py-1.5 text-sm">
                {item}
              </li>
            );
          })}
        </ul>
      </ScrollArea>
    );
  },
  args: { type: "always" },
};
