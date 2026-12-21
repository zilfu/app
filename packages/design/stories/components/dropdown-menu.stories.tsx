import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  CopyIcon,
  EllipsisIcon,
  FolderInputIcon,
  LinkIcon,
  PencilIcon,
  Settings2Icon,
  Trash2Icon,
} from "lucide-react";
import { type ReactNode, useState } from "react";
import { Badge } from "../../src/components/badge";
import { Button } from "../../src/components/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "../../src/components/dropdown-menu";
import { Surface } from "../_shared/specimen";

const meta = {
  title: "Overlays/Dropdown menu",
  component: DropdownMenu,
  parameters: {
    docs: {
      description: {
        component:
          "A list of actions or options behind a button, such as the “…” on a post. Use it for commands and view settings; for picking a value in a form use `Select`, and for searching across the app use `Command`.",
      },
    },
  },
  argTypes: {
    open: { control: false },
    defaultOpen: { control: false },
    onOpenChange: { control: false },
    children: { control: false },
  },
} satisfies Meta<typeof DropdownMenu>;

export default meta;

type Story = StoryObj<typeof meta>;

function PostRow({ children }: { children: ReactNode }) {
  return (
    <Surface className="w-96 gap-3 p-3 flex items-center">
      <div className="size-10 from-amber-200 to-rose-300 dark:from-amber-400/60 dark:to-rose-500/60 shrink-0 rounded-md bg-linear-to-br" />
      <div className="min-w-0 gap-0.5 flex flex-1 flex-col">
        <p className="text-sm truncate text-foreground">Spring collection: first look</p>
        <p className="text-xs text-muted-foreground">Thu, Apr 9 at 9:30 AM</p>
      </div>
      <Badge variant="secondary">Scheduled</Badge>
      {children}
    </Surface>
  );
}

function PostActions({ subOpen }: { subOpen?: boolean }) {
  return (
    <DropdownMenu defaultOpen modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Post actions">
          <EllipsisIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuGroup>
          <DropdownMenuItem>
            <PencilIcon />
            Edit
            <DropdownMenuShortcut>⌘E</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem>
            <CopyIcon />
            Duplicate
            <DropdownMenuShortcut>⌘D</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem>
            <LinkIcon />
            Copy preview link
          </DropdownMenuItem>
          <DropdownMenuSub defaultOpen={subOpen}>
            <DropdownMenuSubTrigger>
              <FolderInputIcon />
              Move to campaign
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="w-44">
              <DropdownMenuItem>Spring launch</DropdownMenuItem>
              <DropdownMenuItem>Always on</DropdownMenuItem>
              <DropdownMenuItem>Behind the scenes</DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive">
          <Trash2Icon />
          Delete post
          <DropdownMenuShortcut>⌘⌫</DropdownMenuShortcut>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export const Default: Story = {
  name: "Post actions",
  parameters: { docs: { story: { inline: false, height: "360px" } } },
  render: () => {
    return (
      <div className="pb-56">
        <PostRow>
          <PostActions />
        </PostRow>
      </div>
    );
  },
};

export const Submenu: Story = {
  parameters: { docs: { story: { inline: false, height: "360px" } } },
  render: () => {
    return (
      <div className="pr-40 pb-56">
        <PostRow>
          <PostActions subOpen />
        </PostRow>
      </div>
    );
  },
};

export const CheckboxAndRadio: Story = {
  name: "Checkbox and radio items",
  parameters: {
    docs: {
      description: {
        story:
          "Checkbox items toggle independent settings; a radio group picks one of several. The check sits on the right so labels stay aligned with plain items.",
      },
      story: { inline: false, height: "400px" },
    },
  },
  render: () => {
    const [drafts, setDrafts] = useState(true);
    const [published, setPublished] = useState(false);
    const [view, setView] = useState("week");

    return (
      <div className="pb-72">
        <DropdownMenu defaultOpen modal={false}>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">
              <Settings2Icon data-icon="inline-start" />
              View
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-52">
            <DropdownMenuLabel>Layout</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={view} onValueChange={setView}>
              <DropdownMenuRadioItem value="week">Week</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="month">Month</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="list">List</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Show</DropdownMenuLabel>
            <DropdownMenuCheckboxItem checked={drafts} onCheckedChange={setDrafts}>
              Drafts
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem checked={published} onCheckedChange={setPublished}>
              Published posts
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem checked disabled>
              Scheduled posts
            </DropdownMenuCheckboxItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  },
};
