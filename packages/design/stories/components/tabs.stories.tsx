import type { Meta, StoryObj } from "@storybook/react-vite";
import { CalendarClockIcon, CheckCircle2Icon, FileTextIcon } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "../../src/components/tabs";
import { Specimen, Specimens } from "../_shared/specimen";

const meta = {
  title: "Layout/Tabs",
  component: Tabs,
  parameters: {
    docs: {
      description: {
        component:
          "Switches between panels that share one place on the page, such as scheduled, draft and published posts. Use a toggle group instead when the options only change how the same content is shown.",
      },
    },
  },
  argTypes: {
    defaultValue: { control: false },
    orientation: { control: false },
    className: { control: false },
  },
} satisfies Meta<typeof Tabs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Variants: Story = {
  render: () => {
    return (
      <Specimens>
        <Specimen label="Text">
          <Tabs defaultValue="scheduled">
            <TabsList>
              <TabsTrigger value="scheduled">Scheduled</TabsTrigger>
              <TabsTrigger value="drafts">Drafts</TabsTrigger>
              <TabsTrigger value="published">Published</TabsTrigger>
            </TabsList>
          </Tabs>
        </Specimen>
        <Specimen label="With icons">
          <Tabs defaultValue="scheduled">
            <TabsList>
              <TabsTrigger value="scheduled">
                <CalendarClockIcon />
                Scheduled
              </TabsTrigger>
              <TabsTrigger value="drafts">
                <FileTextIcon />
                Drafts
              </TabsTrigger>
              <TabsTrigger value="published">
                <CheckCircle2Icon />
                Published
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </Specimen>
        <Specimen label="With counts">
          <Tabs defaultValue="scheduled">
            <TabsList>
              <TabsTrigger value="scheduled">
                Scheduled <Count>12</Count>
              </TabsTrigger>
              <TabsTrigger value="drafts">
                Drafts <Count>5</Count>
              </TabsTrigger>
              <TabsTrigger value="published">
                Published <Count>42</Count>
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </Specimen>
        <Specimen label="Disabled tab">
          <Tabs defaultValue="scheduled">
            <TabsList>
              <TabsTrigger value="scheduled">Scheduled</TabsTrigger>
              <TabsTrigger value="drafts">Drafts</TabsTrigger>
              <TabsTrigger value="approvals" disabled>
                Approvals
              </TabsTrigger>
            </TabsList>
          </Tabs>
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
          <Tabs defaultValue="scheduled">
            <TabsList size="sm">
              <TabsTrigger value="scheduled">
                <CalendarClockIcon />
                Scheduled <Count>12</Count>
              </TabsTrigger>
              <TabsTrigger value="drafts">
                <FileTextIcon />
                Drafts <Count>5</Count>
              </TabsTrigger>
              <TabsTrigger value="published">
                <CheckCircle2Icon />
                Published <Count>42</Count>
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </Specimen>
        <Specimen label="Default, 28px">
          <Tabs defaultValue="scheduled">
            <TabsList>
              <TabsTrigger value="scheduled">
                <CalendarClockIcon />
                Scheduled <Count>12</Count>
              </TabsTrigger>
              <TabsTrigger value="drafts">
                <FileTextIcon />
                Drafts <Count>5</Count>
              </TabsTrigger>
              <TabsTrigger value="published">
                <CheckCircle2Icon />
                Published <Count>42</Count>
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </Specimen>
        <Specimen label="Large, 32px">
          <Tabs defaultValue="scheduled">
            <TabsList size="lg">
              <TabsTrigger value="scheduled">
                <CalendarClockIcon />
                Scheduled <Count>12</Count>
              </TabsTrigger>
              <TabsTrigger value="drafts">
                <FileTextIcon />
                Drafts <Count>5</Count>
              </TabsTrigger>
              <TabsTrigger value="published">
                <CheckCircle2Icon />
                Published <Count>42</Count>
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </Specimen>
      </Specimens>
    );
  },
};

function Count({ children }: { children: React.ReactNode }) {
  return <span className="text-xs text-muted-foreground tabular-nums">{children}</span>;
}
