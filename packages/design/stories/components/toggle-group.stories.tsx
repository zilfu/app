import type { Meta, StoryObj } from "@storybook/react-vite";
import { AlignCenterIcon, AlignLeftIcon, AlignRightIcon } from "lucide-react";
import { ToggleGroup, ToggleGroupItem } from "../../src/components/toggle-group";
import { Specimen, Specimens } from "../_shared/specimen";

const meta = {
  title: "Actions/Toggle group",
  component: ToggleGroup,
  parameters: {
    docs: {
      description: {
        component:
          "A set of toggles that share one state. Use `single` for a choice of one, such as the calendar view, and `multiple` for formatting that combines. Use tabs instead when each option swaps a whole panel.",
      },
    },
  },
  args: { type: "single", variant: "outline", size: "default", spacing: 0 },
  argTypes: {
    type: { control: "inline-radio", options: ["single", "multiple"] },
    variant: { control: "select", options: ["default", "outline"] },
    size: { control: "select", options: ["sm", "default", "lg"] },
    spacing: { control: { type: "number", min: 0, max: 4 } },
    orientation: { control: "inline-radio", options: ["horizontal", "vertical"] },
    className: { control: false },
  },
} satisfies Meta<typeof ToggleGroup>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => {
    const items = (
      <>
        <ToggleGroupItem value="day">Day</ToggleGroupItem>
        <ToggleGroupItem value="week">Week</ToggleGroupItem>
        <ToggleGroupItem value="month">Month</ToggleGroupItem>
      </>
    );

    if (args.type === "multiple") {
      return (
        <ToggleGroup {...args} type="multiple" defaultValue={["week"]}>
          {items}
        </ToggleGroup>
      );
    }

    return (
      <ToggleGroup {...args} type="single" defaultValue="week">
        {items}
      </ToggleGroup>
    );
  },
};

function AlignItems() {
  return (
    <>
      <ToggleGroupItem value="left" aria-label="Align left">
        <AlignLeftIcon />
      </ToggleGroupItem>
      <ToggleGroupItem value="center" aria-label="Align center">
        <AlignCenterIcon />
      </ToggleGroupItem>
      <ToggleGroupItem value="right" aria-label="Align right">
        <AlignRightIcon />
      </ToggleGroupItem>
    </>
  );
}

export const Variants: Story = {
  render: () => {
    return (
      <Specimens>
        <Specimen label="Default">
          <ToggleGroup type="single" defaultValue="left">
            <AlignItems />
          </ToggleGroup>
        </Specimen>
        <Specimen label="Outline">
          <ToggleGroup type="single" variant="outline" defaultValue="left">
            <AlignItems />
          </ToggleGroup>
        </Specimen>
        <Specimen label="Outline, spaced">
          <ToggleGroup type="single" variant="outline" spacing={1} defaultValue="left">
            <AlignItems />
          </ToggleGroup>
        </Specimen>
      </Specimens>
    );
  },
};

export const Sizes: Story = {
  render: () => {
    return (
      <Specimens>
        {(["sm", "default", "lg"] as const).map((size) => {
          return (
            <Specimen
              key={size}
              label={size === "default" ? "Default" : size === "sm" ? "Small" : "Large"}
            >
              <ToggleGroup type="single" variant="outline" size={size} defaultValue="week">
                <ToggleGroupItem value="day">Day</ToggleGroupItem>
                <ToggleGroupItem value="week">Week</ToggleGroupItem>
                <ToggleGroupItem value="month">Month</ToggleGroupItem>
              </ToggleGroup>
            </Specimen>
          );
        })}
      </Specimens>
    );
  },
};
