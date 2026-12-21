import type { Meta, StoryObj } from "@storybook/react-vite";
import { Textarea } from "../../src/components/textarea";
import { Specimen, Specimens } from "../_shared/specimen";

const meta = {
  title: "Forms/Textarea",
  component: Textarea,
  parameters: {
    docs: {
      description: {
        component:
          "Multi-line text that grows with its content: captions, approval notes, bios. Use `Input` for anything that fits on one line.",
      },
    },
  },
  args: {
    placeholder: "What do you want to share?",
    disabled: false,
    readOnly: false,
    "aria-invalid": false,
  },
  argTypes: {
    placeholder: { control: "text" },
    rows: { control: false, description: "Has no effect: the textarea grows with its content." },
    disabled: { control: "boolean" },
    readOnly: { control: "boolean" },
    "aria-invalid": { control: "boolean", description: "Marks the value as wrong." },
    className: { control: false },
  },
  decorators: [
    (Story) => {
      return (
        <div className="w-96">
          <Story />
        </div>
      );
    },
  ],
} satisfies Meta<typeof Textarea>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

const caption =
  "Our winter blend is back. Roasted in small batches, out on Monday in every Northwind shop.";

export const States: Story = {
  decorators: [
    (Story) => {
      return (
        <div className="w-[34rem]">
          <Story />
        </div>
      );
    },
  ],
  render: () => {
    return (
      <Specimens>
        <Specimen label="Placeholder">
          <Textarea aria-label="Caption" placeholder="What do you want to share?" />
        </Specimen>
        <Specimen label="Filled">
          <Textarea aria-label="Caption" defaultValue={caption} />
        </Specimen>
        <Specimen label="Read-only">
          <Textarea aria-label="Published caption" defaultValue={caption} readOnly />
        </Specimen>
        <Specimen label="Disabled">
          <Textarea aria-label="Caption" defaultValue={caption} disabled />
        </Specimen>
        <Specimen label="Invalid">
          <Textarea aria-label="Caption" defaultValue="" aria-invalid placeholder="Add a caption" />
        </Specimen>
      </Specimens>
    );
  },
};
