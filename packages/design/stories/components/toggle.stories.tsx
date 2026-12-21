import type { Meta, StoryObj } from "@storybook/react-vite";
import { BellIcon, BoldIcon, EyeIcon, ItalicIcon, PinIcon } from "lucide-react";
import { Toggle } from "../../src/components/toggle";
import { Specimen, Specimens } from "../_shared/specimen";

const meta = {
  title: "Actions/Toggle",
  component: Toggle,
  parameters: {
    docs: {
      description: {
        component:
          "A button that stays on or off, such as pinning a post or showing the preview. For a set of related options, use a toggle group; for a setting that saves, use a switch.",
      },
    },
  },
  args: { variant: "default", size: "default", "aria-label": "Pin post" },
  argTypes: {
    variant: { control: "select", options: ["default", "outline"] },
    size: { control: "select", options: ["sm", "default", "lg"] },
    pressed: { control: "boolean" },
    disabled: { control: "boolean" },
    asChild: { control: false },
    className: { control: false },
    onPressedChange: { control: false },
  },
} satisfies Meta<typeof Toggle>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => {
    return (
      <Toggle {...args}>
        <PinIcon />
      </Toggle>
    );
  },
};

export const Variants: Story = {
  render: () => {
    return (
      <Specimens>
        <Specimen label="Default">
          <Toggle aria-label="Bold">
            <BoldIcon />
          </Toggle>
          <Toggle aria-label="Italic" defaultPressed>
            <ItalicIcon />
          </Toggle>
        </Specimen>
        <Specimen label="Outline">
          <Toggle variant="outline" aria-label="Bold">
            <BoldIcon />
          </Toggle>
          <Toggle variant="outline" aria-label="Italic" defaultPressed>
            <ItalicIcon />
          </Toggle>
        </Specimen>
        <Specimen label="With text">
          <Toggle variant="outline">
            <EyeIcon />
            Preview
          </Toggle>
          <Toggle variant="outline" defaultPressed>
            <PinIcon />
            Pinned
          </Toggle>
        </Specimen>
      </Specimens>
    );
  },
};

export const Sizes: Story = {
  render: () => {
    return (
      <Specimens>
        <Specimen label="Icon only">
          <Toggle size="sm" variant="outline" aria-label="Pin post">
            <PinIcon />
          </Toggle>
          <Toggle variant="outline" aria-label="Pin post">
            <PinIcon />
          </Toggle>
          <Toggle size="lg" variant="outline" aria-label="Pin post">
            <PinIcon />
          </Toggle>
        </Specimen>
        <Specimen label="With text">
          <Toggle size="sm" variant="outline">
            <EyeIcon />
            Preview
          </Toggle>
          <Toggle variant="outline">
            <EyeIcon />
            Preview
          </Toggle>
          <Toggle size="lg" variant="outline">
            <EyeIcon />
            Preview
          </Toggle>
        </Specimen>
      </Specimens>
    );
  },
};

export const States: Story = {
  render: () => {
    return (
      <Specimens>
        <Specimen label="Off">
          <Toggle variant="outline">
            <BellIcon />
            Notify me
          </Toggle>
        </Specimen>
        <Specimen label="On">
          <Toggle variant="outline" defaultPressed>
            <BellIcon />
            Notify me
          </Toggle>
        </Specimen>
        <Specimen label="Disabled">
          <Toggle variant="outline" disabled>
            <BellIcon />
            Notify me
          </Toggle>
        </Specimen>
      </Specimens>
    );
  },
};
