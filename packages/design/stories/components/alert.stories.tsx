import type { Meta, StoryObj } from "@storybook/react-vite";
import { CalendarCheckIcon, InfoIcon, TriangleAlertIcon } from "lucide-react";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "../../src/components/alert";
import { Button } from "../../src/components/button";
import { Specimen, Specimens } from "../_shared/specimen";

const meta = {
  title: "Feedback/Alert",
  component: Alert,
  parameters: {
    docs: {
      description: {
        component:
          "A message that stays on the page until its cause is fixed. Reach for it for status that belongs to a view, such as an expired channel or a caption over the limit. For a passing confirmation, use a toast instead.",
      },
    },
  },
  args: { variant: "default" },
  argTypes: {
    variant: {
      control: "select",
      options: ["default", "info", "destructive"],
      description: "Tone. `info` for guidance, `destructive` when something failed.",
    },
    className: { control: false },
  },
} satisfies Meta<typeof Alert>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => {
    return (
      <Alert {...args} className="w-md">
        <CalendarCheckIcon />
        <AlertTitle>Your post is scheduled</AlertTitle>
        <AlertDescription>It goes out on Instagram on Monday at 9:00 AM.</AlertDescription>
      </Alert>
    );
  },
};

export const Variants: Story = {
  render: () => {
    return (
      <Specimens className="w-[40rem]">
        <Specimen label="Default" className="block">
          <Alert>
            <CalendarCheckIcon />
            <AlertTitle>Your post is scheduled</AlertTitle>
            <AlertDescription>It goes out on Instagram on Monday at 9:00 AM.</AlertDescription>
          </Alert>
        </Specimen>
        <Specimen label="Info" className="block">
          <Alert variant="info">
            <InfoIcon />
            <AlertTitle>Captions are trimmed on X</AlertTitle>
            <AlertDescription>
              X shows the first 280 characters. The rest still posts to the other channels.
            </AlertDescription>
          </Alert>
        </Specimen>
        <Specimen label="Destructive" className="block">
          <Alert variant="destructive">
            <TriangleAlertIcon />
            <AlertTitle>Could not publish to LinkedIn</AlertTitle>
            <AlertDescription>
              The connection expired. Reconnect the channel to retry.
            </AlertDescription>
          </Alert>
        </Specimen>
      </Specimens>
    );
  },
};

export const Anatomy: Story = {
  render: () => {
    return (
      <Specimens className="w-[40rem]">
        <Specimen label="Title only" className="block">
          <Alert>
            <CalendarCheckIcon />
            <AlertTitle>12 posts are scheduled this week</AlertTitle>
          </Alert>
        </Specimen>
        <Specimen label="Without icon" className="block">
          <Alert>
            <AlertTitle>Approvals are on</AlertTitle>
            <AlertDescription>Posts wait for a reviewer before they go out.</AlertDescription>
          </Alert>
        </Specimen>
        <Specimen label="With action" className="block">
          <Alert variant="destructive">
            <TriangleAlertIcon />
            <AlertTitle>LinkedIn disconnected</AlertTitle>
            <AlertDescription>3 scheduled posts are on hold.</AlertDescription>
            <AlertAction>
              <Button size="sm" variant="outline">
                Reconnect
              </Button>
            </AlertAction>
          </Alert>
        </Specimen>
      </Specimens>
    );
  },
};
