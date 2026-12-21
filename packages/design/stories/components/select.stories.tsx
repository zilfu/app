import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Select, type SelectOption } from "../../src/components/select";
import { Specimen, Specimens } from "../_shared/specimen";

function Dot({ className }: { className: string }) {
  return <span aria-hidden className={`size-2 shrink-0 rounded-full ${className}`} />;
}

const channels: SelectOption[] = [
  { value: "instagram", label: "Instagram", icon: <Dot className="bg-pink-500" /> },
  { value: "linkedin", label: "LinkedIn", icon: <Dot className="bg-sky-600" /> },
  { value: "x", label: "X", icon: <Dot className="bg-foreground" /> },
  { value: "threads", label: "Threads", icon: <Dot className="bg-neutral-500" /> },
  { value: "tiktok", label: "TikTok", icon: <Dot className="bg-teal-400" /> },
];

const roles: SelectOption[] = [
  { value: "admin", label: "Admin" },
  { value: "editor", label: "Editor" },
  { value: "contributor", label: "Contributor" },
  { value: "approver", label: "Approver" },
];

const timezones: SelectOption[] = [
  "Europe/Rome",
  "Europe/London",
  "Europe/Berlin",
  "Europe/Madrid",
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "America/Sao_Paulo",
  "Asia/Tokyo",
  "Asia/Singapore",
  "Australia/Sydney",
  "Africa/Lagos",
].map((zone) => {
  return { value: zone, label: zone.replace("_", " ") };
});

const meta = {
  title: "Forms/Select",
  component: Select,
  parameters: {
    docs: {
      description: {
        component:
          "Picks one value from a list. The list opens in a popover with a check on the current choice, and gets a search box once it passes eight options. Use `Radio group` instead when there are only two or three choices and they deserve to be seen at once.",
      },
    },
  },
  args: {
    value: undefined,
    options: channels,
    placeholder: "Pick a channel",
    size: "default",
    disabled: false,
    "aria-invalid": false,
    "aria-label": "Channel",
    onValueChange: () => {},
  },
  argTypes: {
    size: { control: "inline-radio", options: ["sm", "default"] },
    placeholder: { control: "text" },
    disabled: { control: "boolean" },
    searchable: { control: "boolean" },
    "aria-invalid": { control: "boolean", description: "Marks the choice as missing or wrong." },
    options: { control: false },
    value: { control: false },
    onValueChange: { control: false },
    renderValue: { control: false },
    className: { control: false },
    contentClassName: { control: false },
    defaultOpen: { control: false },
  },
} satisfies Meta<typeof Select>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => {
    const [value, setValue] = useState<string | undefined>(args.value);

    return <Select {...args} value={value} onValueChange={setValue} className="w-56" />;
  },
};

export const States: Story = {
  render: () => {
    return (
      <Specimens className="w-[28rem]">
        <Specimen label="Placeholder">
          <Select
            aria-label="Channel"
            value={undefined}
            onValueChange={() => {}}
            options={channels}
            placeholder="Pick a channel"
            className="w-56"
          />
        </Specimen>
        <Specimen label="Selected">
          <Select
            aria-label="Role"
            value="editor"
            onValueChange={() => {}}
            options={roles}
            className="w-56"
          />
        </Specimen>
        <Specimen label="With icon">
          <Select
            aria-label="Channel"
            value="linkedin"
            onValueChange={() => {}}
            options={channels}
            className="w-56"
          />
        </Specimen>
        <Specimen label="Disabled">
          <Select
            aria-label="Role"
            value="admin"
            onValueChange={() => {}}
            options={roles}
            disabled
            className="w-56"
          />
        </Specimen>
        <Specimen label="Invalid">
          <Select
            aria-label="Channel"
            value={undefined}
            onValueChange={() => {}}
            options={channels}
            placeholder="Pick a channel"
            aria-invalid
            className="w-56"
          />
        </Specimen>
      </Specimens>
    );
  },
};

export const Sizes: Story = {
  render: () => {
    return (
      <Specimens className="w-[28rem]">
        <Specimen label="Small, 24px">
          <Select
            aria-label="Role"
            size="sm"
            value="approver"
            onValueChange={() => {}}
            options={roles}
            className="w-48"
          />
        </Specimen>
        <Specimen label="Default, 28px">
          <Select
            aria-label="Role"
            value="approver"
            onValueChange={() => {}}
            options={roles}
            className="w-48"
          />
        </Specimen>
        <Specimen label="Large, 32px">
          <Select
            aria-label="Role"
            size="lg"
            value="approver"
            onValueChange={() => {}}
            options={roles}
            className="w-48"
          />
        </Specimen>
      </Specimens>
    );
  },
};

export const Open: Story = {
  parameters: { docs: { story: { inline: false, height: "360px" } } },
  render: () => {
    const [value, setValue] = useState<string | undefined>("instagram");

    return (
      <div className="h-72">
        <Select
          aria-label="Channel"
          value={value}
          onValueChange={setValue}
          options={channels}
          className="w-56"
          defaultOpen
        />
      </div>
    );
  },
};

export const LongList: Story = {
  name: "Long list with search",
  parameters: { docs: { story: { inline: false, height: "420px" } } },
  render: () => {
    const [value, setValue] = useState<string | undefined>("Europe/Rome");

    return (
      <div className="h-96">
        <Select
          aria-label="Timezone"
          value={value}
          onValueChange={setValue}
          options={timezones}
          searchPlaceholder="Search timezones"
          className="w-64"
          defaultOpen
        />
      </div>
    );
  },
};
