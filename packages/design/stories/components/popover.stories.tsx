import type { Meta, StoryObj } from "@storybook/react-vite";
import { CalendarDaysIcon, ClockIcon } from "lucide-react";
import { Button } from "../../src/components/button";
import {
  Popover,
  PopoverAnchor,
  PopoverArrow,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "../../src/components/popover";

const meta = {
  title: "Overlays/Popover",
  component: Popover,
  parameters: {
    docs: {
      description: {
        component:
          "A small panel anchored to the control that opened it, for extra detail or a quick edit that doesn't deserve a `Dialog`. It is interactive and stays open until dismissed; for a read-only preview on hover use a `Hover card`, for a label use a `Tooltip`.",
      },
    },
  },
  argTypes: {
    open: { control: false },
    defaultOpen: { control: false },
    onOpenChange: { control: false },
    children: { control: false },
  },
} satisfies Meta<typeof Popover>;

export default meta;

type Story = StoryObj<typeof meta>;

const slots = [
  { time: "9:30 AM", day: "Tue", reach: 100 },
  { time: "12:15 PM", day: "Wed", reach: 82 },
  { time: "6:00 PM", day: "Thu", reach: 64 },
];

export const Default: Story = {
  name: "Best time to post",
  parameters: { docs: { story: { inline: false, height: "380px" } } },
  render: () => {
    return (
      <div className="min-h-80 pt-4 flex items-start">
        <Popover defaultOpen>
          <PopoverTrigger asChild>
            <Button variant="outline">
              <ClockIcon data-icon="inline-start" />
              Best time to post
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="start"
            className="w-80"
            onOpenAutoFocus={(event) => {
              return event.preventDefault();
            }}
          >
            <PopoverHeader>
              <PopoverTitle>Best time to post</PopoverTitle>
              <PopoverDescription>
                When your Instagram audience was most active over the last 30 days.
              </PopoverDescription>
            </PopoverHeader>
            <ul className="gap-3 flex flex-col">
              {slots.map((slot) => {
                return (
                  <li
                    key={slot.time}
                    className="gap-3 grid grid-cols-[6rem_1fr_2.5rem] items-center"
                  >
                    <span className="whitespace-nowrap text-foreground">
                      {slot.day} {slot.time}
                    </span>
                    <span className="h-1.5 overflow-hidden rounded-full bg-muted">
                      <span
                        className="block h-full rounded-full bg-primary"
                        style={{ width: `${slot.reach}%` }}
                      />
                    </span>
                    <span className="text-xs text-right text-muted-foreground tabular-nums">
                      {slot.reach}%
                    </span>
                  </li>
                );
              })}
            </ul>
            <Button className="self-start">Schedule for Tue 9:30 AM</Button>
          </PopoverContent>
        </Popover>
      </div>
    );
  },
};
export const WithArrow: Story = {
  name: "With arrow",
  parameters: {
    docs: {
      description: {
        story:
          "Add `PopoverArrow` only when the popover appears on its own, like this feature hint, and has to point at what it is about.",
      },
      story: { inline: false, height: "300px" },
    },
  },
  render: () => {
    return (
      <div className="min-h-64 pt-4 flex items-start">
        <Popover defaultOpen>
          <PopoverAnchor asChild>
            <Button variant="outline">
              <CalendarDaysIcon data-icon="inline-start" />
              Calendar
            </Button>
          </PopoverAnchor>
          <PopoverContent
            side="right"
            align="start"
            sideOffset={6}
            alignOffset={-10}
            className="w-64"
            // A hint that appears on its own must not steal focus from the page.
            onOpenAutoFocus={(event) => {
              return event.preventDefault();
            }}
          >
            <PopoverHeader>
              <PopoverTitle>New: drag to reschedule</PopoverTitle>
              <PopoverDescription>
                Move a post to another day in the calendar and every channel follows.
              </PopoverDescription>
            </PopoverHeader>
            <Button variant="secondary" className="self-start">
              Got it
            </Button>
            <PopoverArrow />
          </PopoverContent>
        </Popover>
      </div>
    );
  },
};
