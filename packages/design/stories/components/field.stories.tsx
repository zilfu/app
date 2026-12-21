import type { Meta, StoryObj } from "@storybook/react-vite";
import { Checkbox } from "../../src/components/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "../../src/components/field";
import { Input } from "../../src/components/input";
import { Switch } from "../../src/components/switch";
import { Specimen, Specimens } from "../_shared/specimen";

const meta = {
  title: "Forms/Field",
  component: Field,
  parameters: {
    docs: {
      description: {
        component:
          "Lays out one control with its label, description and error, and keeps spacing and states consistent across forms. Group fields with `FieldGroup`, and give a set of related fields a heading with `FieldSet` and `FieldLegend`.",
      },
    },
  },
  args: { orientation: "vertical" },
  argTypes: {
    orientation: {
      control: "inline-radio",
      options: ["vertical", "horizontal", "responsive"],
      description: "`responsive` stacks below the `@md` container width of its `FieldGroup`.",
    },
    className: { control: false },
  },
} satisfies Meta<typeof Field>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => {
    return (
      <FieldGroup className="w-96">
        <Field {...args}>
          <FieldLabel htmlFor="pg-name">Workspace name</FieldLabel>
          <Input id="pg-name" placeholder="Acme Studio" />
        </Field>
      </FieldGroup>
    );
  },
};

export const Anatomy: Story = {
  render: () => {
    return (
      <Specimens className="w-[34rem]">
        <Specimen label="Label" align="start" className="block">
          <Field>
            <FieldLabel htmlFor="an-name">Workspace name</FieldLabel>
            <Input id="an-name" defaultValue="Northwind Coffee" />
          </Field>
        </Specimen>
        <Specimen label="Description" align="start" className="block">
          <Field>
            <FieldLabel htmlFor="an-slug">Workspace URL</FieldLabel>
            <Input id="an-slug" defaultValue="northwind" />
            <FieldDescription>Used in approval links you share with clients.</FieldDescription>
          </Field>
        </Specimen>
        <Specimen label="Error" align="start" className="block">
          <Field data-invalid>
            <FieldLabel htmlFor="an-email">Billing email</FieldLabel>
            <Input id="an-email" defaultValue="billing@northwind" aria-invalid />
            <FieldError>Enter a full email address.</FieldError>
          </Field>
        </Specimen>
        <Specimen label="Disabled" align="start" className="block">
          <Field data-disabled="true">
            <FieldLabel htmlFor="an-plan">Plan</FieldLabel>
            <Input id="an-plan" defaultValue="Team, billed yearly" disabled />
            <FieldDescription>Only the workspace owner can change the plan.</FieldDescription>
          </Field>
        </Specimen>
      </Specimens>
    );
  },
};

export const Orientation: Story = {
  render: () => {
    return (
      <Specimens className="w-[34rem]">
        <Specimen label="Vertical" align="start" className="block">
          <Field>
            <FieldLabel htmlFor="or-v">Display name</FieldLabel>
            <Input id="or-v" placeholder="Maria Rossi" />
          </Field>
        </Specimen>
        <Specimen label="Horizontal" align="start" className="block">
          <Field orientation="horizontal">
            <Checkbox id="or-h" defaultChecked />
            <FieldLabel htmlFor="or-h">Shorten links in captions</FieldLabel>
          </Field>
        </Specimen>
        <Specimen label="With content" align="start" className="block">
          <Field orientation="horizontal">
            <FieldContent>
              <FieldLabel htmlFor="or-c">First comment</FieldLabel>
              <FieldDescription>
                Post the hashtags as the first comment on Instagram.
              </FieldDescription>
            </FieldContent>
            <Switch id="or-c" defaultChecked />
          </Field>
        </Specimen>
      </Specimens>
    );
  },
};
