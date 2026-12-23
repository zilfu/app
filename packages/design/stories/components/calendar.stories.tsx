import type { Meta, StoryObj } from "@storybook/react-vite";
import { addDays, startOfToday } from "date-fns";
import { useState } from "react";
import type { DateRange } from "react-day-picker";
import { Calendar } from "../../src/components/calendar";

const meta = {
  title: "Dates/Calendar",
  component: Calendar,
  parameters: {
    docs: {
      description: {
        component:
          "A month grid for picking one day, several days or a range. Use it inline when the dates are the content, like the content calendar; reach for `DateRangePicker` or `DateTimePicker` when the date is one field in a form or a toolbar.",
      },
    },
    controls: { include: ["numberOfMonths", "weekStartsOn", "showOutsideDays", "captionLayout"] },
  },
} satisfies Meta<typeof Calendar>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Standalone calendars sit on the canvas, so they carry the card surface. */
const panel = "rounded-xl shadow-xs ring-1 ring-foreground/10";

const today = startOfToday();

export const Single: Story = {
  render: () => {
    const [date, setDate] = useState<Date | undefined>(addDays(today, 2));

    return (
      <Calendar
        mode="single"
        selected={date}
        onSelect={setDate}
        weekStartsOn={1}
        className={panel}
      />
    );
  },
};

export const Range: Story = {
  render: () => {
    const [range, setRange] = useState<DateRange | undefined>({
      from: addDays(today, 3),
      to: addDays(today, 9),
    });

    return (
      <Calendar
        mode="range"
        numberOfMonths={2}
        selected={range}
        onSelect={setRange}
        weekStartsOn={1}
        className={panel}
      />
    );
  },
};

export const Multiple: Story = {
  render: () => {
    const [days, setDays] = useState<Date[] | undefined>([
      addDays(today, 1),
      addDays(today, 3),
      addDays(today, 8),
    ]);

    return (
      <Calendar
        mode="multiple"
        selected={days}
        onSelect={setDays}
        weekStartsOn={1}
        className={panel}
      />
    );
  },
};

export const DisabledPastDays: Story = {
  name: "Disabled past days",
  render: () => {
    const [date, setDate] = useState<Date | undefined>();

    return (
      <Calendar
        mode="single"
        selected={date}
        onSelect={setDate}
        weekStartsOn={1}
        disabled={{ before: today }}
        className={panel}
      />
    );
  },
};

export const MonthDropdowns: Story = {
  name: "Month and year dropdowns",
  render: () => {
    const [date, setDate] = useState<Date | undefined>(today);

    return (
      <Calendar
        mode="single"
        selected={date}
        onSelect={setDate}
        weekStartsOn={1}
        captionLayout="dropdown"
        startMonth={new Date(today.getFullYear() - 1, 0)}
        endMonth={new Date(today.getFullYear() + 1, 11)}
        className={panel}
      />
    );
  },
};
