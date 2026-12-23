import type { Meta, StoryObj } from "@storybook/react-vite";
import { Label } from "../../src/components/label";
import { Switch } from "../../src/components/switch";
import { Specimen, Specimens } from "../_shared/specimen";

const meta = {
  title: "Forms/Switch",
  component: Switch,
  parameters: {
    docs: {
      description: {
        component:
          "An on/off setting that applies the moment it is flipped, with no save button. Inside a form that is submitted later, use `Checkbox` instead.",
      },
    },
  },
  args: { defaultChecked: true, size: "default", disabled: false },
  argTypes: {
    size: { control: "inline-radio", options: ["sm", "default"] },
    disabled: { control: "boolean" },
    defaultChecked: { control: "boolean" },
    checked: { control: false },
    onCheckedChange: { control: false },
    asChild: { control: false },
    className: { control: false },
  },
} satisfies Meta<typeof Switch>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => {
    return (
      <Label>
        <Switch {...args} />
        Auto-publish approved posts
      </Label>
    );
  },
};

export const Sizes: Story = {
  render: () => {
    return (
      <Specimens>
        <Specimen label="Small">
          <Switch size="sm" aria-label="Small, off" />
          <Switch size="sm" aria-label="Small, on" defaultChecked />
        </Specimen>
        <Specimen label="Default">
          <Switch aria-label="Default, off" />
          <Switch aria-label="Default, on" defaultChecked />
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
          <Switch aria-label="Off" />
        </Specimen>
        <Specimen label="On">
          <Switch aria-label="On" defaultChecked />
        </Specimen>
        <Specimen label="Disabled">
          <Switch aria-label="Disabled, off" disabled />
          <Switch aria-label="Disabled, on" disabled defaultChecked />
        </Specimen>
        <Specimen label="Invalid">
          <Switch aria-label="Invalid" aria-invalid />
        </Specimen>
      </Specimens>
    );
  },
};
