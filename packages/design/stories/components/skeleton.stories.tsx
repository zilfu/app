import type { Meta, StoryObj } from "@storybook/react-vite";
import { Skeleton } from "../../src/components/skeleton";
import { Specimen, Specimens, Surface } from "../_shared/specimen";

const meta = {
  title: "Feedback/Skeleton",
  component: Skeleton,
  parameters: {
    docs: {
      description: {
        component:
          "A placeholder in the shape of the content that is loading. Compose it to match the real layout, so nothing jumps when the data arrives. Use an empty state when the request finished with nothing to show.",
      },
    },
  },
  argTypes: { className: { control: false } },
} satisfies Meta<typeof Skeleton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Shapes: Story = {
  render: () => {
    return (
      <Surface>
        <Specimens className="w-[28rem]">
          <Specimen label="Line of text">
            <Skeleton className="h-4 w-64" />
          </Specimen>
          <Specimen label="Avatar">
            <Skeleton className="size-9 rounded-full" />
          </Specimen>
          <Specimen label="Badge">
            <Skeleton className="h-5 w-16 rounded-full" />
          </Specimen>
          <Specimen label="Media">
            <Skeleton className="aspect-video w-48 rounded-lg" />
          </Specimen>
        </Specimens>
      </Surface>
    );
  },
};
