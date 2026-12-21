import type { Meta, StoryObj } from "@storybook/react-vite";
import { SendIcon, Trash2Icon } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "../../src/components/alert-dialog";
import { Button } from "../../src/components/button";

const meta = {
  title: "Overlays/Alert dialog",
  component: AlertDialog,
  parameters: {
    docs: {
      description: {
        component:
          "Interrupts to confirm one consequential action. It has no close button and ignores clicks outside: the only ways out are the two answers. Use a `Dialog` when the user has something to fill in.",
      },
    },
  },
  argTypes: {
    open: { control: false },
    defaultOpen: { control: false },
    onOpenChange: { control: false },
    children: { control: false },
  },
} satisfies Meta<typeof AlertDialog>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Destructive: Story = {
  parameters: { docs: { story: { inline: false, height: "320px" } } },
  render: () => {
    return (
      <AlertDialog defaultOpen>
        <AlertDialogTrigger asChild>
          <Button variant="destructive">
            <Trash2Icon data-icon="inline-start" />
            Delete post
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete post?</AlertDialogTitle>
            <AlertDialogDescription>
              “Spring collection: first look” is removed from the calendar and from the queue on 3
              channels. This can’t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep post</AlertDialogCancel>
            <AlertDialogAction variant="destructive">Delete post</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    );
  },
};

export const Confirm: Story = {
  parameters: { docs: { story: { inline: false, height: "320px" } } },
  render: () => {
    return (
      <AlertDialog defaultOpen>
        <AlertDialogTrigger asChild>
          <Button>
            <SendIcon data-icon="inline-start" />
            Publish now
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Publish to 4 channels now?</AlertDialogTitle>
            <AlertDialogDescription>
              The post skips its 9:30 AM slot and goes out to Instagram, LinkedIn, X and Threads
              right away.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction>Publish now</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    );
  },
};

export const WithTrigger: Story = {
  name: "With trigger",
  parameters: {
    docs: {
      description: {
        story: "Closed until the trigger is pressed. Escape answers with the cancel action.",
      },
    },
  },
  render: () => {
    return (
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="outline">
            <Trash2Icon data-icon="inline-start" />
            Delete post
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete post?</AlertDialogTitle>
            <AlertDialogDescription>
              It is removed from the calendar and the queue. This can’t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep post</AlertDialogCancel>
            <AlertDialogAction variant="destructive">Delete post</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    );
  },
};
