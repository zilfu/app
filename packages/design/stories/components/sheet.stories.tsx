import type { Meta, StoryObj } from "@storybook/react-vite";
import { PanelRightIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Avatar, AvatarFallback } from "../../src/components/avatar";
import { Badge } from "../../src/components/badge";
import { Button } from "../../src/components/button";
import { Field, FieldLabel } from "../../src/components/field";
import { Separator } from "../../src/components/separator";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "../../src/components/sheet";
import { Textarea } from "../../src/components/textarea";
import { Specimen, Specimens } from "../_shared/specimen";

const meta = {
  title: "Overlays/Sheet",
  component: Sheet,
  parameters: {
    docs: {
      description: {
        component:
          "A panel that slides in from an edge of the screen. Use it for details and secondary tasks that need more room than a `Dialog`, such as a post's details or calendar filters, while the page stays in view behind it.",
      },
    },
  },
  argTypes: {
    open: { control: false },
    defaultOpen: { control: false },
    onOpenChange: { control: false },
    children: { control: false },
  },
} satisfies Meta<typeof Sheet>;

export default meta;

type Story = StoryObj<typeof meta>;

function Detail({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="gap-3 grid grid-cols-[6.5rem_1fr] items-center">
      <dt className="text-muted-foreground">{term}</dt>
      <dd className="gap-1.5 flex flex-wrap items-center text-foreground">{children}</dd>
    </div>
  );
}

export const Default: Story = {
  name: "Post details",
  parameters: { docs: { story: { inline: false, height: "640px" } } },
  render: () => {
    return (
      <Sheet defaultOpen>
        <SheetTrigger asChild>
          <Button variant="outline">
            <PanelRightIcon data-icon="inline-start" />
            Post details
          </Button>
        </SheetTrigger>
        <SheetContent
          // Showcase only: keep focus off the first field so the story loads clean.
          onOpenAutoFocus={(event) => {
            return event.preventDefault();
          }}
        >
          <SheetHeader>
            <SheetTitle>Spring collection: first look</SheetTitle>
            <SheetDescription>Scheduled by Maya Chen, waiting for approval.</SheetDescription>
          </SheetHeader>
          <div className="gap-5 px-4 flex flex-1 flex-col overflow-y-auto">
            <div className="h-28 from-amber-200 via-rose-200 to-fuchsia-300 dark:from-amber-400/50 dark:via-rose-400/50 dark:to-fuchsia-500/50 shrink-0 rounded-lg bg-linear-to-br" />
            <dl className="gap-3 flex flex-col">
              <Detail term="Status">
                <Badge variant="secondary">In review</Badge>
              </Detail>
              <Detail term="Channels">
                <Badge variant="outline">Instagram</Badge>
                <Badge variant="outline">LinkedIn</Badge>
                <Badge variant="outline">Threads</Badge>
              </Detail>
              <Detail term="Goes out">Thu, Apr 9 at 9:30 AM</Detail>
              <Detail term="Approver">
                <Avatar size="sm">
                  <AvatarFallback>JO</AvatarFallback>
                </Avatar>
                Jonas Ortiz
              </Detail>
            </dl>
            <Separator />
            <Field>
              <FieldLabel htmlFor="sheet-caption">Caption</FieldLabel>
              <Textarea
                id="sheet-caption"
                className="min-h-20"
                defaultValue="Soft colours, light layers. Our spring collection lands next week, and here is your first look."
              />
            </Field>
          </div>
          <SheetFooter>
            <SheetClose asChild>
              <Button variant="outline">Cancel</Button>
            </SheetClose>
            <Button>Save changes</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    );
  },
};

const sides = [
  { side: "top", label: "Top", title: "Upload queue", text: "3 of 5 videos processed." },
  { side: "right", label: "Right", title: "Post details", text: "The default side." },
  { side: "bottom", label: "Bottom", title: "Bulk edit", text: "12 posts selected." },
  { side: "left", label: "Left", title: "Filter calendar", text: "Narrow down the view." },
] as const;

export const Sides: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "`side` picks the edge. Left and right float as a rounded panel on wider screens; top and bottom run edge to edge and grow with their content.",
      },
    },
  },
  render: () => {
    return (
      <Specimens>
        <Specimen label="Press to open">
          {sides.map(({ side, label, title, text }) => {
            return (
              <Sheet key={side}>
                <SheetTrigger asChild>
                  <Button variant="outline">{label}</Button>
                </SheetTrigger>
                <SheetContent side={side}>
                  <SheetHeader>
                    <SheetTitle>{title}</SheetTitle>
                    <SheetDescription>{text}</SheetDescription>
                  </SheetHeader>
                </SheetContent>
              </Sheet>
            );
          })}
        </Specimen>
      </Specimens>
    );
  },
};
