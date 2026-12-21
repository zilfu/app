import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  AlertCircleIcon,
  CheckIcon,
  ClockIcon,
  PencilLineIcon,
  ShieldAlertIcon,
  XIcon,
} from "lucide-react";
import { Badge } from "../../src/components/badge";
import { Specimen, Specimens } from "../_shared/specimen";

const meta = {
  title: "Data display/Badge",
  component: Badge,
  parameters: {
    docs: {
      description: {
        component:
          "A short, non-interactive label for status or a count. Use the tinted variants (`success`, `warning`, `info`, `destructive`) for a post's state, and `outline` or `secondary` for neutral tags such as a channel. If it does something on click, use a `Button`.",
      },
    },
  },
  args: { children: "Scheduled", variant: "info" },
  argTypes: {
    variant: {
      control: "select",
      options: ["default", "secondary", "outline", "success", "warning", "info", "destructive"],
    },
    asChild: { control: false },
    className: { control: false },
  },
} satisfies Meta<typeof Badge>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => {
    return (
      <Specimens>
        <Specimen label="Default">
          <Badge>New</Badge>
        </Specimen>
        <Specimen label="Secondary">
          <Badge variant="secondary">Draft</Badge>
        </Specimen>
        <Specimen label="Outline">
          <Badge variant="outline">Instagram</Badge>
        </Specimen>
        <Specimen label="Success">
          <Badge variant="success">Published</Badge>
        </Specimen>
        <Specimen label="Warning">
          <Badge variant="warning">Needs approval</Badge>
        </Specimen>
        <Specimen label="Info">
          <Badge variant="info">Scheduled</Badge>
        </Specimen>
        <Specimen label="Destructive">
          <Badge variant="destructive">Failed</Badge>
        </Specimen>
      </Specimens>
    );
  },
};

const statuses = [
  { label: "Published", variant: "success", icon: CheckIcon, note: "Live" },
  { label: "Scheduled", variant: "info", icon: ClockIcon, note: "Queued" },
  { label: "Draft", variant: "secondary", icon: PencilLineIcon, note: "Team only" },
  {
    label: "Needs approval",
    variant: "warning",
    icon: ShieldAlertIcon,
    note: "Waiting on review",
  },
  {
    label: "Failed",
    variant: "destructive",
    icon: AlertCircleIcon,
    note: "Channel refused it",
  },
] as const;

export const PostStatus: Story = {
  name: "Post status",
  render: () => {
    return (
      <Specimens>
        {statuses.map((status) => {
          const Icon = status.icon;

          return (
            <Specimen key={status.label} label={status.note} className="gap-2">
              <Badge variant={status.variant}>
                <Icon data-icon="inline-start" />
                {status.label}
              </Badge>
              <Badge variant={status.variant}>{status.label}</Badge>
            </Specimen>
          );
        })}
      </Specimens>
    );
  },
};

export const WithIcons: Story = {
  render: () => {
    return (
      <Specimens>
        <Specimen label="Leading icon">
          <Badge variant="success">
            <CheckIcon data-icon="inline-start" />
            Published
          </Badge>
        </Specimen>
        <Specimen label="Trailing icon">
          <Badge variant="outline">
            LinkedIn
            <XIcon data-icon="inline-end" />
          </Badge>
        </Specimen>
        <Specimen label="Count">
          <Badge variant="secondary" className="tabular-nums">
            24
          </Badge>
          <Badge className="tabular-nums">3</Badge>
        </Specimen>
      </Specimens>
    );
  },
};
