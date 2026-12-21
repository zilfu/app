import type { Meta, StoryObj } from "@storybook/react-vite";
import { Checkbox } from "../../src/components/checkbox";
import { Input } from "../../src/components/input";
import { Label } from "../../src/components/label";
import { Switch } from "../../src/components/switch";
import { Specimen, Specimens } from "../_shared/specimen";

const meta = {
  title: "Forms/Label",
  component: Label,
  parameters: {
    docs: {
      description: {
        component:
          "Names a control and makes it clickable. Above a field it is medium weight; wrapped around a checkbox, radio or switch it drops to regular, because it reads as an option rather than a heading. Inside forms, prefer `FieldLabel` from `Field`.",
      },
    },
  },
  args: { children: "Workspace name" },
  argTypes: {
    children: { control: "text" },
    asChild: { control: false },
    className: { control: false },
  },
} satisfies Meta<typeof Label>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => {
    return (
      <Specimens className="w-[28rem]">
        <Specimen label="Above a field" className="gap-2 flex-col items-stretch">
          <Label htmlFor="label-name">Workspace name</Label>
          <Input id="label-name" placeholder="Acme Studio" />
        </Specimen>
        <Specimen label="Around a checkbox">
          <Label>
            <Checkbox defaultChecked />
            Send me the weekly digest
          </Label>
        </Specimen>
        <Specimen label="Around a switch">
          <Label>
            <Switch defaultChecked />
            Auto-publish approved posts
          </Label>
        </Specimen>
        <Specimen label="Disabled control">
          <Label>
            <Checkbox disabled />
            Suggest hashtags
          </Label>
        </Specimen>
      </Specimens>
    );
  },
};
