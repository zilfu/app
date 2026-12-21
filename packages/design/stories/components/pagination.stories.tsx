import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "../../src/components/pagination";
import { Specimen, Specimens } from "../_shared/specimen";

const meta = {
  title: "Layout/Pagination",
  component: Pagination,
  parameters: {
    docs: {
      description: {
        component:
          "Steps through pages of a table or list. Buttons by default; pass `asChild` with your router's link to render anchors.",
      },
    },
  },
  argTypes: {
    className: { control: false },
  },
} satisfies Meta<typeof Pagination>;

export default meta;

type Story = StoryObj<typeof meta>;

export const States: Story = {
  render: () => {
    return (
      <Specimens>
        <Specimen label="Numbered">
          <Pagination className="justify-start">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious />
              </PaginationItem>
              <PaginationItem>
                <PaginationLink>1</PaginationLink>
              </PaginationItem>
              <PaginationItem>
                <PaginationLink isActive>2</PaginationLink>
              </PaginationItem>
              <PaginationItem>
                <PaginationLink>3</PaginationLink>
              </PaginationItem>
              <PaginationItem>
                <PaginationEllipsis />
              </PaginationItem>
              <PaginationItem>
                <PaginationLink>12</PaginationLink>
              </PaginationItem>
              <PaginationItem>
                <PaginationNext />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </Specimen>
        <Specimen label="Previous and next">
          <Pagination className="justify-start">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious />
              </PaginationItem>
              <PaginationItem>
                <PaginationNext />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </Specimen>
        <Specimen label="As links">
          <Pagination className="justify-start">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious asChild>
                  <a href="#page-1" />
                </PaginationPrevious>
              </PaginationItem>
              <PaginationItem>
                <PaginationLink asChild isActive>
                  <a href="#page-2">2</a>
                </PaginationLink>
              </PaginationItem>
              <PaginationItem>
                <PaginationNext asChild>
                  <a href="#page-3" />
                </PaginationNext>
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </Specimen>
      </Specimens>
    );
  },
};
