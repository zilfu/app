import type { Meta, StoryObj } from "@storybook/react-vite";
import { Input } from "../../src/components/input";
import { Specimen, Specimens } from "../_shared/specimen";

const meta = {
  title: "Forms/Input",
  component: Input,
  parameters: {
    docs: {
      description: {
        component:
          "A single line of text: names, handles, links, emails. Reach for `Textarea` when the answer can run to several lines, and for `Input group` when the field needs an icon, a prefix or a button inside it.",
      },
    },
  },
  args: {
    placeholder: "Acme Studio",
    type: "text",
    disabled: false,
    readOnly: false,
    "aria-invalid": false,
  },
  argTypes: {
    type: {
      control: "select",
      options: ["text", "email", "password", "url", "number", "search"],
    },
    placeholder: { control: "text" },
    disabled: { control: "boolean" },
    readOnly: { control: "boolean" },
    "aria-invalid": { control: "boolean", description: "Marks the value as wrong." },
    className: { control: false },
  },
  decorators: [
    (Story) => {
      return (
        <div className="w-80">
          <Story />
        </div>
      );
    },
  ],
} satisfies Meta<typeof Input>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: () => {
    return (
      <Specimens>
        <Specimen label="Small, 24px">
          <Input size="sm" aria-label="Post title" placeholder="Post title" />
        </Specimen>
        <Specimen label="Default, 28px">
          <Input aria-label="Post title" placeholder="Post title" />
        </Specimen>
        <Specimen label="Large, 32px">
          <Input size="lg" aria-label="Post title" placeholder="Post title" />
        </Specimen>
      </Specimens>
    );
  },
};

export const States: Story = {
  decorators: [
    (Story) => {
      return (
        <div className="w-[30rem]">
          <Story />
        </div>
      );
    },
  ],
  render: () => {
    return (
      <Specimens>
        <Specimen label="Placeholder">
          <Input aria-label="Workspace name" placeholder="Acme Studio" />
        </Specimen>
        <Specimen label="Filled">
          <Input aria-label="Workspace name" defaultValue="Northwind Coffee" />
        </Specimen>
        <Specimen label="Read-only">
          <Input aria-label="Workspace ID" defaultValue="ws_8f2k1d" readOnly />
        </Specimen>
        <Specimen label="Disabled">
          <Input aria-label="Billing email" defaultValue="billing@northwind.co" disabled />
        </Specimen>
        <Specimen label="Invalid">
          <Input aria-label="Instagram handle" defaultValue="@north wind" aria-invalid />
        </Specimen>
      </Specimens>
    );
  },
};

export const Types: Story = {
  decorators: [
    (Story) => {
      return (
        <div className="w-[30rem]">
          <Story />
        </div>
      );
    },
  ],
  render: () => {
    return (
      <Specimens>
        <Specimen label="Email">
          <Input type="email" aria-label="Email" placeholder="you@company.com" />
        </Specimen>
        <Specimen label="Password">
          <Input type="password" aria-label="Password" defaultValue="correct-horse" />
        </Specimen>
        <Specimen label="URL">
          <Input type="url" aria-label="Link in bio" placeholder="https://northwind.co" />
        </Specimen>
        <Specimen label="Number">
          <Input type="number" aria-label="Posts per day" defaultValue={3} min={1} max={10} />
        </Specimen>
      </Specimens>
    );
  },
};
