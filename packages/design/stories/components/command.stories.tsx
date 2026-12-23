import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  CalendarDaysIcon,
  ChartColumnIcon,
  FileTextIcon,
  PenLineIcon,
  SettingsIcon,
  UserPlusIcon,
  UsersIcon,
} from "lucide-react";
import { useState } from "react";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "../../src/components/command";

const meta = {
  title: "Overlays/Command",
  component: Command,
  parameters: {
    docs: {
      description: {
        component:
          "A searchable list of actions and places, filtered as you type. Open it as a palette with `CommandDialog` (⌘K) to jump anywhere in Zilfu, or embed `Command` where a long list needs a search box. For a short list of actions on one object, use a `Dropdown menu`.",
      },
    },
  },
  argTypes: {
    children: { control: false },
    className: { control: false },
  },
} satisfies Meta<typeof Command>;

export default meta;

type Story = StoryObj<typeof meta>;

function PaletteItems({ listClassName }: { listClassName?: string }) {
  return (
    <>
      <CommandInput placeholder="Search posts, channels and actions" />
      <CommandList className={listClassName}>
        <CommandEmpty>No matches. Try a post title or a channel name.</CommandEmpty>
        <CommandGroup heading="Actions">
          <CommandItem>
            <PenLineIcon />
            Create post
            <CommandShortcut>C</CommandShortcut>
          </CommandItem>
          <CommandItem>
            <UserPlusIcon />
            Invite a teammate
          </CommandItem>
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Go to">
          <CommandItem>
            <CalendarDaysIcon />
            Calendar
            <CommandShortcut>G C</CommandShortcut>
          </CommandItem>
          <CommandItem>
            <ChartColumnIcon />
            Analytics
            <CommandShortcut>G A</CommandShortcut>
          </CommandItem>
          <CommandItem>
            <UsersIcon />
            Team
            <CommandShortcut>G T</CommandShortcut>
          </CommandItem>
          <CommandItem>
            <SettingsIcon />
            Settings
            <CommandShortcut>⌘,</CommandShortcut>
          </CommandItem>
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Recent posts">
          <CommandItem>
            <FileTextIcon />
            Spring collection: first look
          </CommandItem>
          <CommandItem>
            <FileTextIcon />
            Meet the makers, part 2
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </>
  );
}

export const Palette: Story = {
  name: "Command palette",
  parameters: { docs: { story: { inline: false, height: "560px" } } },
  render: () => {
    const [open, setOpen] = useState(true);

    return (
      <>
        <p className="text-sm text-muted-foreground">
          Press{" "}
          <button
            type="button"
            onClick={() => {
              return setOpen(true);
            }}
            className="px-1.5 py-0.5 text-xs rounded-md bg-card text-foreground ring-1 ring-foreground/10"
          >
            ⌘K
          </button>{" "}
          to search
        </p>
        <CommandDialog open={open} onOpenChange={setOpen}>
          <Command>
            <PaletteItems listClassName="max-h-[26rem]" />
          </Command>
        </CommandDialog>
      </>
    );
  },
};

export const Inline: Story = {
  parameters: {
    docs: {
      description: {
        story: "Embedded in a page, give it the overlay surface so it reads as one panel.",
      },
    },
  },
  render: () => {
    return (
      <Command className="w-96 shadow-lg ring-1 ring-foreground/10">
        <PaletteItems />
      </Command>
    );
  },
};

export const Empty: Story = {
  name: "No results",
  render: () => {
    const [search, setSearch] = useState("carousel");

    return (
      <Command className="w-96 shadow-lg ring-1 ring-foreground/10">
        <CommandInput
          value={search}
          onValueChange={setSearch}
          placeholder="Search posts, channels and actions"
        />
        <CommandList>
          <CommandEmpty>No matches. Try a post title or a channel name.</CommandEmpty>
          <CommandGroup heading="Go to">
            <CommandItem>
              <CalendarDaysIcon />
              Calendar
            </CommandItem>
            <CommandItem>
              <ChartColumnIcon />
              Analytics
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    );
  },
};
