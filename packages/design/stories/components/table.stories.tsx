import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Badge } from "../../src/components/badge";
import { Checkbox } from "../../src/components/checkbox";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "../../src/components/table";

const meta = {
  title: "Data display/Table",
  component: Table,
  parameters: {
    docs: {
      description: {
        component:
          "Rows of records that share columns, like posts or invoices. Put it inside a `Card` or a bordered panel: the table itself has no surface. Right-align numbers and use `tabular-nums` so they line up.",
      },
    },
  },
  argTypes: {
    className: { control: false },
    containerClassName: { control: false },
  },
} satisfies Meta<typeof Table>;

export default meta;

type Story = StoryObj<typeof meta>;

const statusVariant = {
  Published: "success",
  Scheduled: "info",
  "Needs approval": "warning",
  Draft: "secondary",
  Failed: "destructive",
} as const;

type Status = keyof typeof statusVariant;

const posts: Array<{
  id: string;
  title: string;
  channel: string;
  date: string;
  status: Status;
  reach?: number;
  engagement?: string;
}> = [
  {
    id: "1",
    title: "Launch week recap",
    channel: "LinkedIn",
    date: "Dec 15, 09:30",
    status: "Published",
    reach: 12840,
    engagement: "5.2%",
  },
  {
    id: "2",
    title: "Customer story: Lisa",
    channel: "Instagram",
    date: "Dec 16, 12:00",
    status: "Published",
    reach: 4310,
    engagement: "6.8%",
  },
  {
    id: "3",
    title: "Barista tips, part 3",
    channel: "Threads",
    date: "Dec 17, 18:15",
    status: "Failed",
  },
  {
    id: "4",
    title: "Holiday opening hours",
    channel: "Instagram",
    date: "Dec 19, 08:00",
    status: "Needs approval",
  },
  { id: "5", title: "New blend teaser", channel: "X", date: "Dec 20, 17:00", status: "Scheduled" },
  { id: "6", title: "Year in review", channel: "LinkedIn", date: "No date yet", status: "Draft" },
];

/** The table has no surface of its own; this is the panel it sits in. */
const panel = "w-[44rem] overflow-hidden rounded-xl bg-card shadow-xs ring-1 ring-foreground/10";

export const Default: Story = {
  render: () => {
    return (
      <div className={panel}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Post</TableHead>
              <TableHead>Channel</TableHead>
              <TableHead>Publish date</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {posts.map((post) => {
              return (
                <TableRow key={post.id}>
                  <TableCell>{post.title}</TableCell>
                  <TableCell className="text-muted-foreground">{post.channel}</TableCell>
                  <TableCell className="text-muted-foreground tabular-nums">{post.date}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant[post.status]}>{post.status}</Badge>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    );
  },
};

const published = posts.filter((post) => {
  return post.reach !== undefined;
});

export const WithFooter: Story = {
  name: "Numbers and footer",
  render: () => {
    return (
      <div className={panel}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Post</TableHead>
              <TableHead>Channel</TableHead>
              <TableHead className="text-right">Reach</TableHead>
              <TableHead className="text-right">Engagement</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {published.map((post) => {
              return (
                <TableRow key={post.id}>
                  <TableCell>{post.title}</TableCell>
                  <TableCell className="text-muted-foreground">{post.channel}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {post.reach?.toLocaleString("en-US")}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{post.engagement}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
          <TableFooter>
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={2}>Total</TableCell>
              <TableCell className="text-right tabular-nums">17,150</TableCell>
              <TableCell className="text-right tabular-nums">5.6%</TableCell>
            </TableRow>
          </TableFooter>
          <TableCaption className="mb-4">Published in the last 7 days.</TableCaption>
        </Table>
      </div>
    );
  },
};

export const Selectable: Story = {
  name: "Selectable rows",
  render: () => {
    const [selected, setSelected] = useState<string[]>(["4"]);
    const all = selected.length === posts.length;

    return (
      <div className={panel}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <Checkbox
                  aria-label="Select all posts"
                  checked={all ? true : selected.length > 0 ? "indeterminate" : false}
                  onCheckedChange={() => {
                    setSelected(
                      all
                        ? []
                        : posts.map((post) => {
                            return post.id;
                          }),
                    );
                  }}
                />
              </TableHead>
              <TableHead>Post</TableHead>
              <TableHead>Channel</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {posts.map((post) => {
              const isSelected = selected.includes(post.id);

              return (
                <TableRow key={post.id} data-state={isSelected ? "selected" : undefined}>
                  <TableCell>
                    <Checkbox
                      aria-label={`Select ${post.title}`}
                      checked={isSelected}
                      onCheckedChange={(checked) => {
                        setSelected((current) => {
                          return checked
                            ? [...current, post.id]
                            : current.filter((id) => {
                                return id !== post.id;
                              });
                        });
                      }}
                    />
                  </TableCell>
                  <TableCell>{post.title}</TableCell>
                  <TableCell className="text-muted-foreground">{post.channel}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant[post.status]}>{post.status}</Badge>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    );
  },
};
