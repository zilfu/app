import type { Meta, StoryObj } from "@storybook/react-vite";
import { MoreHorizontalIcon } from "lucide-react";
import { Button } from "../../src/components/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../../src/components/card";

const meta = {
  title: "Data display/Card",
  component: Card,
  parameters: {
    docs: {
      description: {
        component:
          "A white panel that groups one topic: a report, a channel, a setting. Compose it from `CardHeader`, `CardContent` and `CardFooter`. For a plain panel with no header, `Surface` in the stories is enough.",
      },
    },
  },
  argTypes: {
    className: { control: false },
  },
} satisfies Meta<typeof Card>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => {
    return (
      <Card {...args} className="w-96">
        <CardHeader>
          <CardTitle>Weekly digest</CardTitle>
          <CardDescription>A summary of your posts, every Monday at 09:00.</CardDescription>
          <CardAction>
            <Button variant="ghost" size="icon" aria-label="Digest options">
              <MoreHorizontalIcon />
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            <span className="text-foreground">12 posts</span> published,{" "}
            <span className="text-foreground">3</span> scheduled and{" "}
            <span className="text-foreground">1</span> waiting for approval this week.
          </p>
        </CardContent>
        <CardFooter className="gap-2 justify-end">
          <Button variant="ghost">Skip this week</Button>
          <Button>Open report</Button>
        </CardFooter>
      </Card>
    );
  },
};

export const Anatomy: Story = {
  name: "With dividers",
  render: () => {
    return (
      <Card className="w-96">
        <CardHeader className="border-b">
          <CardTitle>Approval rules</CardTitle>
          <CardDescription>Who signs off before a post goes out.</CardDescription>
        </CardHeader>
        <CardContent className="gap-3 flex flex-col">
          {[
            ["Instagram", "Ama Mensah"],
            ["LinkedIn", "Maya Kim"],
            ["X and Threads", "No approval needed"],
          ].map(([channel, approver]) => {
            return (
              <div key={channel} className="gap-4 flex items-center justify-between">
                <span>{channel}</span>
                <span className="text-muted-foreground">{approver}</span>
              </div>
            );
          })}
        </CardContent>
        <CardFooter className="justify-end border-t">
          <Button variant="outline">Edit rules</Button>
        </CardFooter>
      </Card>
    );
  },
};
