import type { Meta, StoryObj } from "@storybook/react-vite";
import { Checkbox } from "../../src/components/checkbox";
import { Field, FieldContent, FieldDescription, FieldLabel } from "../../src/components/field";
import { Label } from "../../src/components/label";
import { Specimen, Specimens } from "../_shared/specimen";

const meta = {
  title: "Forms/Checkbox",
  component: Checkbox,
  parameters: {
    docs: {
      description: {
        component:
          "Turns an option on or off as part of a form that is saved later, or picks several items from a list. Use `Switch` for settings that take effect immediately, and `Radio group` when only one choice is allowed.",
      },
    },
  },
  args: { checked: true, disabled: false, "aria-invalid": false },
  argTypes: {
    checked: {
      control: "inline-radio",
      options: [true, false, "indeterminate"],
      description: "`indeterminate` shows a dash, for a parent whose children are mixed.",
    },
    disabled: { control: "boolean" },
    "aria-invalid": { control: "boolean" },
    asChild: { control: false },
    className: { control: false },
    onCheckedChange: { control: false },
  },
} satisfies Meta<typeof Checkbox>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => {
    return (
      <Label>
        <Checkbox {...args} />
        Notify me when a post fails
      </Label>
    );
  },
};

export const States: Story = {
  render: () => {
    return (
      <Specimens>
        <Specimen label="Unchecked">
          <Checkbox aria-label="Unchecked" />
        </Specimen>
        <Specimen label="Checked">
          <Checkbox aria-label="Checked" defaultChecked />
        </Specimen>
        <Specimen label="Indeterminate">
          <Checkbox aria-label="Indeterminate" checked="indeterminate" />
        </Specimen>
        <Specimen label="Disabled">
          <Checkbox aria-label="Disabled, unchecked" disabled />
          <Checkbox aria-label="Disabled, checked" disabled defaultChecked />
        </Specimen>
        <Specimen label="Invalid">
          <Checkbox aria-label="Invalid" aria-invalid />
        </Specimen>
      </Specimens>
    );
  },
};

export const WithLabel: Story = {
  name: "With label",
  render: () => {
    return (
      <Specimens>
        <Specimen label="Label">
          <Label>
            <Checkbox defaultChecked />
            Send me the weekly digest
          </Label>
        </Specimen>
        <Specimen label="With description">
          <Field orientation="horizontal" className="w-80">
            <Checkbox id="cb-approvals" defaultChecked />
            <FieldContent>
              <FieldLabel htmlFor="cb-approvals">Require approval</FieldLabel>
              <FieldDescription>Posts wait for an approver before they go out.</FieldDescription>
            </FieldContent>
          </Field>
        </Specimen>
        <Specimen label="Disabled">
          <Field orientation="horizontal" data-disabled="true" className="w-80">
            <Checkbox id="cb-ai" disabled />
            <FieldLabel htmlFor="cb-ai">Suggest hashtags</FieldLabel>
          </Field>
        </Specimen>
      </Specimens>
    );
  },
};
