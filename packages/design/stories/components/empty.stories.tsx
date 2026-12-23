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
import { Specimen, Specimens, Surface } from "../_shared/specimen";

const meta = {
  title: "Feedback/Empty",
  component: Empty,
  parameters: {
    docs: {
      description: {
        component:
          "Fills a view that has nothing to show yet. Say why it is empty and offer the one action that fills it. Use a skeleton instead while content is still loading.",
      },
    },
  },
  argTypes: { className: { control: false } },
} satisfies Meta<typeof Empty>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Anatomy: Story = {
  render: () => {
    return (
      <Specimens className="w-[44rem]">
        <Specimen label="Icon, text, action" className="block">
          <Surface className="p-0">
            <Empty className="p-8">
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
          </Surface>
        </Specimen>
        <Specimen label="Text only" className="block">
          <Surface className="p-0">
            <Empty className="p-8">
              <EmptyHeader>
                <EmptyTitle>No comments yet</EmptyTitle>
                <EmptyDescription>Teammates can leave feedback on the draft here.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          </Surface>
        </Specimen>
      </Specimens>
    );
  },
};
