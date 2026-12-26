import { Button } from "@zilfu/design/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@zilfu/design/command";
import { Popover, PopoverContent, PopoverTrigger } from "@zilfu/design/popover";
import { ChevronsUpDownIcon } from "lucide-react";
import { useRef, useState } from "react";
import type { OrganizationSpace, SpaceIds } from "../types";

/** Get a short text for what someone can open. */
export function spaceAccessLabel(spaceIds: SpaceIds, spaces: OrganizationSpace[]): string {
  if (spaceIds === null) {
    return "All workspaces";
  }

  return (
    spaces
      .filter((space) => {
        return spaceIds.includes(space.id);
      })
      .map((space) => {
        return space.name;
      })
      .join(", ") || "No workspaces"
  );
}

/** More workspaces than this get a search field. */
const SEARCH_THRESHOLD = 6;

/**
 * Chooses between every workspace and only some of them.
 *
 * The choice is passed on when the list closes, so that several workspaces are one change.
 */
export function SpaceAccessSelect({
  id,
  spaces,
  value,
  onChange,
}: {
  id?: string;
  spaces: OrganizationSpace[];
  value: SpaceIds;
  onChange: (spaceIds: SpaceIds) => void;
}) {
  const [draft, setDraft] = useState<SpaceIds | undefined>();
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const anchor = useRef<HTMLSpanElement>(null);
  const open = draft !== undefined;
  const chosen = open ? draft : value;

  const onOpenChange = (isOpen: boolean) => {
    if (isOpen) {
      // Inside a sheet, the list can only scroll when it renders within it.
      setContainer(anchor.current?.closest<HTMLElement>("[role=dialog]") ?? null);
      setDraft(value);

      return;
    }

    if (draft !== undefined && !sameSpaces(draft, value)) {
      onChange(draft);
    }

    setDraft(undefined);
  };

  const toggle = (space: OrganizationSpace) => {
    if (chosen === null) {
      return setDraft([space.id]);
    }

    if (!chosen.includes(space.id)) {
      return setDraft([...chosen, space.id]);
    }

    // Someone without any workspace would have nowhere to go, so the last one stays.
    if (chosen.length > 1) {
      setDraft(
        chosen.filter((spaceId) => {
          return spaceId !== space.id;
        }),
      );
    }
  };

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <span ref={anchor} hidden />
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          size="lg"
          role="combobox"
          aria-label="Workspaces"
          aria-expanded={open}
          className="w-full justify-between gap-2 font-normal"
        >
          <span className="truncate">{spaceAccessLabel(chosen, spaces)}</span>
          <ChevronsUpDownIcon className="size-3.5 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        container={container}
        align="start"
        className="w-(--radix-popover-trigger-width) rounded-lg p-0"
      >
        <Command className="rounded-lg!">
          {spaces.length > SEARCH_THRESHOLD && <CommandInput placeholder="Search workspaces…" />}
          <CommandList className="max-h-72">
            <CommandEmpty>Nothing found.</CommandEmpty>
            <CommandGroup>
              <CommandItem
                value="All workspaces"
                data-checked={chosen === null}
                onSelect={() => {
                  return setDraft(null);
                }}
              >
                All workspaces
              </CommandItem>
            </CommandGroup>
            <CommandSeparator />
            <CommandGroup>
              {spaces.map((space) => {
                return (
                  <CommandItem
                    key={space.id}
                    value={`${space.name} ${space.id}`}
                    data-checked={chosen !== null && chosen.includes(space.id)}
                    onSelect={() => {
                      return toggle(space);
                    }}
                  >
                    <span className="truncate">{space.name}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function sameSpaces(left: SpaceIds, right: SpaceIds): boolean {
  if (left === null || right === null) {
    return left === right;
  }

  return (
    left.length === right.length &&
    left.every((id) => {
      return right.includes(id);
    })
  );
}
