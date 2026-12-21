import type { Meta, StoryObj } from "@storybook/react-vite";
import { ArrowRightIcon, PlusIcon, SendIcon, Trash2Icon } from "lucide-react";
import { Button } from "../../src/components/button";
import { Specimen, Specimens } from "../_shared/specimen";

const meta = {
  title: "Actions/Button",
  component: Button,
  parameters: {
    docs: {
      description: {
        component:
          "Triggers an action. Use one `default` button per view for the main action, `outline` or `secondary` for the rest, and `ghost` inside toolbars and dense rows.",
      },
    },
  },
  args: { children: "Schedule post", variant: "default", size: "default" },
  argTypes: {
    variant: {
      control: "select",
      options: ["default", "secondary", "outline", "ghost", "destructive"],
      description: "Visual weight. Pick by importance, not by colour.",
    },
    size: {
      control: "select",
      options: ["sm", "default", "lg", "icon-sm", "icon", "icon-lg"],
      description:
        "Default (28px) fits most places. sm (24px) for dense rows, lg (32px) for the one main action.",
    },
    disabled: { control: "boolean" },
    asChild: { control: false },
  },
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => {
    return (
      <Specimens>
        <Specimen label="Default">
          <Button>Schedule post</Button>
        </Specimen>
        <Specimen label="Secondary">
          <Button variant="secondary">Save draft</Button>
        </Specimen>
        <Specimen label="Outline">
          <Button variant="outline">Preview</Button>
        </Specimen>
        <Specimen label="Ghost">
          <Button variant="ghost">Cancel</Button>
        </Specimen>
        <Specimen label="Destructive">
          <Button variant="destructive">Delete post</Button>
        </Specimen>
      </Specimens>
    );
  },
};

export const Sizes: Story = {
  render: () => {
    return (
      <Specimens>
        <Specimen label="Small, 24px">
          <Button size="sm">Schedule post</Button>
          <Button size="sm" variant="outline">
            Preview
          </Button>
          <Button size="sm" variant="outline">
            <PlusIcon data-icon="inline-start" />
            New post
          </Button>
          <Button size="icon-sm" variant="outline" aria-label="New post">
            <PlusIcon />
          </Button>
        </Specimen>
        <Specimen label="Default, 28px">
          <Button>Schedule post</Button>
          <Button variant="outline">Preview</Button>
          <Button variant="outline">
            <PlusIcon data-icon="inline-start" />
            New post
          </Button>
          <Button size="icon" variant="outline" aria-label="New post">
            <PlusIcon />
          </Button>
        </Specimen>
        <Specimen label="Large, 32px">
          <Button size="lg">Schedule post</Button>
          <Button size="lg" variant="outline">
            Preview
          </Button>
          <Button size="lg" variant="outline">
            <PlusIcon data-icon="inline-start" />
            New post
          </Button>
          <Button size="icon-lg" variant="outline" aria-label="New post">
            <PlusIcon />
          </Button>
        </Specimen>
      </Specimens>
    );
  },
};

export const WithIcons: Story = {
  render: () => {
    return (
      <Specimens>
        <Specimen label="Leading icon">
          <Button>
            <SendIcon data-icon="inline-start" />
            Publish now
          </Button>
          <Button variant="destructive">
            <Trash2Icon data-icon="inline-start" />
            Delete
          </Button>
        </Specimen>
        <Specimen label="Trailing icon">
          <Button variant="outline">
            Continue
            <ArrowRightIcon data-icon="inline-end" />
          </Button>
        </Specimen>
      </Specimens>
    );
  },
};

export const States: Story = {
  render: () => {
    return (
      <Specimens>
        <Specimen label="Disabled">
          <Button disabled>Schedule post</Button>
          <Button variant="outline" disabled>
            Preview
          </Button>
        </Specimen>
        <Specimen label="Invalid">
          <Button variant="outline" aria-invalid>
            Pick a channel
          </Button>
        </Specimen>
      </Specimens>
    );
  },
};
