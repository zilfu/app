import type { Meta, StoryObj } from "@storybook/react-vite";
import { CalendarPlusIcon } from "lucide-react";
import { Button } from "../../src/components/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "../../src/components/empty";
import { Skeleton } from "../../src/components/skeleton";

const meta: Meta = {
  title: "Components/Empty and skeleton",
};

export default meta;

type Story = StoryObj;

export const EmptyState: Story = {
  name: "Empty",
  render: () => {
    return (
      <Empty className="w-md border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <CalendarPlusIcon />
          </EmptyMedia>
          <EmptyTitle>No posts scheduled</EmptyTitle>
          <EmptyDescription>Plan your first post and it shows up here.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button>Create post</Button>
        </EmptyContent>
      </Empty>
    );
  },
};

export const SkeletonStory: Story = {
  name: "Skeleton",
  render: () => {
    return (
      <div className="w-80 gap-3 flex items-center">
        <Skeleton className="size-10 rounded-full" />
        <div className="gap-2 flex flex-1 flex-col">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      </div>
    );
  },
};
