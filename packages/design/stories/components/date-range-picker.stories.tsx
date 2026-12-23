import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { fn } from "storybook/test";
import { DateRangePicker } from "../../src/components/date-range-picker";
import { presetRange, todayIn } from "../../src/lib/date-range";
import { Specimen, Specimens } from "../_shared/specimen";

const timezone = "Europe/Rome";
const last30 = presetRange(30, timezone);

const meta = {
  title: "Dates/Date range picker",
  component: DateRangePicker,
  parameters: {
    docs: {
      description: {
        component:
          "A button that opens presets and a two-month calendar, for filtering by a span of days, as in analytics or the post history. Dates are `YYYY-MM-DD` strings read in the workspace timezone, so a range never shifts with the viewer's clock.",
      },
    },
  },
  args: {
    ...last30,
    timezone,
    onChange: fn(),
    size: "default",
    align: "start",
    includeFuturePresets: false,
  },
  argTypes: {
    size: { control: "inline-radio", options: ["sm", "default"] },
    align: { control: "inline-radio", options: ["start", "center", "end"] },
    includeFuturePresets: {
      control: "boolean",
      description: "Adds Next 7 and Next 30 days, for views that look ahead like the queue.",
    },
    maxDate: { control: "text", description: "Last selectable day, as `YYYY-MM-DD`." },
    from: { control: false },
    to: { control: false },
    timezone: { control: false },
    onChange: { control: false },
    className: { control: false },
    defaultOpen: { control: false },
  },
} satisfies Meta<typeof DateRangePicker>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => {
    const [range, setRange] = useState({ from: args.from, to: args.to });

    return (
      <DateRangePicker
        {...args}
        {...range}
        onChange={(next) => {
          setRange(next);
          args.onChange(next);
        }}
      />
    );
  },
};

export const Open: Story = {
  args: { maxDate: todayIn(timezone), defaultOpen: true },
  parameters: {
    layout: "padded",
    docs: { story: { inline: false, height: "480px" } },
  },
  render: (args) => {
    const [range, setRange] = useState({ from: args.from, to: args.to });

    return <DateRangePicker {...args} {...range} onChange={setRange} />;
  },
};

export const WithUpcomingPresets: Story = {
  name: "Open, with upcoming presets",
  args: { ...presetRange(7, timezone), includeFuturePresets: true, defaultOpen: true },
  parameters: {
    layout: "padded",
    docs: { story: { inline: false, height: "560px" } },
  },
  render: (args) => {
    const [range, setRange] = useState({ from: args.from, to: args.to });

    return <DateRangePicker {...args} {...range} onChange={setRange} />;
  },
};

export const Sizes: Story = {
  render: (args) => {
    return (
      <Specimens>
        <Specimen label="Small, 24px, in toolbars">
          <DateRangePicker {...args} size="sm" />
        </Specimen>
        <Specimen label="Default, 28px">
          <DateRangePicker {...args} />
        </Specimen>
        <Specimen label="Large, 32px">
          <DateRangePicker {...args} size="lg" />
        </Specimen>
      </Specimens>
    );
  },
};
