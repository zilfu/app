import type { Meta, StoryObj } from "@storybook/react-vite";
import { addDays, startOfToday } from "date-fns";
import type * as React from "react";
import { useState } from "react";
import { fn } from "storybook/test";
import { DateTimePicker } from "../../src/components/date-time-picker";
import { Specimen, Specimens } from "../_shared/specimen";

const meta = {
  title: "Dates/Date time picker",
  component: DateTimePicker,
  parameters: {
    docs: {
      description: {
        component:
          "Picks a day and a time in one popover, for when a post goes out. Past days are disabled unless `allowPast` is set; use `minuteStep` to offer round times instead of every minute.",
      },
    },
  },
  args: {
    value: undefined,
    onChange: fn(),
    placeholder: "Pick a date and time",
    minuteStep: 5,
    allowPast: false,
    invalid: false,
    disabled: false,
  },
  argTypes: {
    minuteStep: { control: "select", options: [1, 5, 15, 30] },
    value: { control: false },
    onChange: { control: false },
    describedBy: { control: false },
    className: { control: false },
    defaultOpen: { control: false },
  },
} satisfies Meta<typeof DateTimePicker>;

export default meta;

type Story = StoryObj<typeof meta>;

const fieldWidth = [
  (Story: () => React.ReactNode) => {
    return (
      <div className="w-72">
        <Story />
      </div>
    );
  },
];

function at(daysFromToday: number, hours: number, minutes: number) {
  const date = addDays(startOfToday(), daysFromToday);

  date.setHours(hours, minutes);

  return date;
}

export const Playground: Story = {
  decorators: fieldWidth,
  render: (args) => {
    const [value, setValue] = useState<Date | undefined>(args.value);

    return (
      <DateTimePicker
        {...args}
        value={value}
        onChange={(next) => {
          setValue(next);
          args.onChange(next);
        }}
      />
    );
  },
};

export const Open: Story = {
  args: { value: at(2, 9, 30), defaultOpen: true },
  decorators: fieldWidth,
  parameters: {
    layout: "padded",
    docs: { story: { inline: false, height: "440px" } },
  },
  render: (args) => {
    const [value, setValue] = useState<Date | undefined>(args.value);

    return <DateTimePicker {...args} value={value} onChange={setValue} />;
  },
};

export const Sizes: Story = {
  decorators: fieldWidth,
  render: (args) => {
    return (
      <Specimens>
        <Specimen label="Small, 24px">
          <DateTimePicker {...args} size="sm" value={at(2, 9, 30)} className="w-full" />
        </Specimen>
        <Specimen label="Default, 28px">
          <DateTimePicker {...args} value={at(2, 9, 30)} className="w-full" />
        </Specimen>
        <Specimen label="Large, 32px">
          <DateTimePicker {...args} size="lg" value={at(2, 9, 30)} className="w-full" />
        </Specimen>
      </Specimens>
    );
  },
};

export const States: Story = {
  decorators: [
    (Story) => {
      return (
        <div className="w-[28rem]">
          <Story />
        </div>
      );
    },
  ],
  render: (args) => {
    return (
      <Specimens>
        <Specimen label="Empty">
          <DateTimePicker {...args} className="w-full" />
        </Specimen>
        <Specimen label="Filled">
          <DateTimePicker {...args} value={at(2, 9, 30)} className="w-full" />
        </Specimen>
        <Specimen label="Invalid">
          <DateTimePicker {...args} value={at(-1, 18, 0)} invalid className="w-full" />
        </Specimen>
        <Specimen label="Disabled">
          <DateTimePicker {...args} value={at(2, 9, 30)} disabled className="w-full" />
        </Specimen>
      </Specimens>
    );
  },
};
