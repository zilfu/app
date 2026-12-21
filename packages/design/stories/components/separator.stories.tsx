import type { Meta, StoryObj } from "@storybook/react-vite";
import { Separator } from "../../src/components/separator";
import { Specimen, Specimens } from "../_shared/specimen";

const meta = {
  title: "Layout/Separator",
  component: Separator,
  parameters: {
    docs: {
      description: {
        component:
          "A hairline that splits related groups inside one surface. Prefer spacing first; reach for a separator when groups sit close and still need a boundary.",
      },
    },
  },
  args: { orientation: "horizontal" },
  argTypes: {
    orientation: { control: "inline-radio", options: ["horizontal", "vertical"] },
    decorative: { control: "boolean" },
    asChild: { control: false },
    className: { control: false },
  },
} satisfies Meta<typeof Separator>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Orientation: Story = {
  render: () => {
    return (
      <Specimens className="w-[32rem]">
        <Specimen label="Horizontal" className="block">
          <div className="gap-3 text-sm flex flex-col">
            <span>Scheduled posts</span>
            <Separator />
            <span>Drafts</span>
          </div>
        </Specimen>
        <Specimen label="Vertical">
          <div className="h-5 gap-3 text-sm flex items-center">
            <span>Calendar</span>
            <Separator orientation="vertical" />
            <span>Inbox</span>
            <Separator orientation="vertical" />
            <span>Analytics</span>
          </div>
        </Specimen>
      </Specimens>
    );
  },
};
