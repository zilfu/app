import { ChevronsUpDownIcon } from "lucide-react";
import * as React from "react";
import { cn } from "../lib/utils";
import { Button } from "./button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "./command";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

export type SelectOption = {
  value: string;
  label: string;
  /** Shown before the label, in the list and on the trigger. */
  icon?: React.ReactNode;
};

/** Past this many options the list gets a search box. */
const SEARCH_THRESHOLD = 8;

/**
 * The app's one dropdown: a button that opens a short list, with a check on
 * the current choice and a search box once the list is long enough to need
 * one — the same picker as the analytics account switcher.
 *
 * It replaces the Radix select, whose full-height native-style menu sat apart
 * from every other popover in the app. Inside a sheet or dialog the list
 * portals into that modal on its own: portalled to the body it would sit
 * outside the modal's scroll lock, and a long list could not scroll.
 */
function Select({
  value,
  onValueChange,
  options,
  placeholder = "Select…",
  disabled,
  id,
  size = "default",
  className,
  contentClassName,
  searchable,
  searchPlaceholder = "Search…",
  renderValue,
  align = "start",
  defaultOpen = false,
  "aria-label": ariaLabel,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
}: {
  value: string | undefined;
  onValueChange: (value: string) => void;
  options: readonly SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  size?: "sm" | "default" | "lg";
  className?: string;
  contentClassName?: string;
  /** Force the search box on or off; by default it appears for long lists. */
  searchable?: boolean;
  searchPlaceholder?: string;
  /** What the trigger shows for the current choice, when not icon + label. */
  renderValue?: (option: SelectOption) => React.ReactNode;
  align?: "start" | "center" | "end";
  /** Render with the list already open, for docs and tests. */
  defaultOpen?: boolean;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}) {
  const [open, setOpen] = React.useState(defaultOpen);
  const [container, setContainer] = React.useState<HTMLElement | null>(null);
  const anchor = React.useRef<HTMLSpanElement>(null);

  const selected = options.find((option) => {
    return option.value === value;
  });

  const withSearch = searchable ?? options.length > SEARCH_THRESHOLD;

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setContainer(anchor.current?.closest<HTMLElement>("[role=dialog]") ?? null);
        }

        setOpen(next);
      }}
    >
      <span ref={anchor} hidden />
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          size={size}
          role="combobox"
          aria-label={ariaLabel}
          aria-expanded={open}
          aria-invalid={ariaInvalid}
          aria-describedby={ariaDescribedBy}
          disabled={disabled}
          data-slot="select-trigger"
          className={cn(
            // An outline button sized like a field: it opens a menu, so it is raised (ledge,
            // press) like every button, but keeps field type and corners, at the same heights as Input.
            "justify-between gap-2 rounded-lg font-normal h-7 px-2.5 text-sm data-[size=sm]:h-6 data-[size=sm]:px-2 data-[size=sm]:text-xs data-[size=lg]:h-8 data-[size=lg]:px-3 [&_svg:not([class*='size-'])]:size-3.5 data-[size=sm]:[&_svg:not([class*='size-'])]:size-3 aria-expanded:translate-y-[2px] aria-expanded:shadow-none aria-invalid:shadow-ledge aria-invalid:focus-visible:shadow-[var(--ledge),var(--invalid-in)]",
            className,
          )}
        >
          <span className="min-w-0 gap-2 flex items-center">
            {selected ? (
              renderValue ? (
                renderValue(selected)
              ) : (
                <>
                  {selected.icon}
                  <span className="truncate">{selected.label}</span>
                </>
              )
            ) : (
              <span className="truncate text-muted-foreground">{placeholder}</span>
            )}
          </span>
          <ChevronsUpDownIcon className="size-3.5 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        container={container}
        align={align}
        className={cn(
          "w-auto min-w-(--radix-popover-trigger-width) rounded-lg p-0",
          contentClassName,
        )}
      >
        {/* Panel radius matches the 10px trigger; options are inset 4px, so their radius is
            10 - 4 = 6px and their corners run parallel to the panel's. */}
        <Command className="rounded-lg! **:data-[slot=input-group]:rounded-[6px]!">
          {withSearch && <CommandInput placeholder={searchPlaceholder} />}
          <CommandList className="max-h-64">
            <CommandEmpty>Nothing found.</CommandEmpty>
            <CommandGroup className="py-0">
              {options.map((option) => {
                return (
                  <CommandItem
                    key={option.value}
                    className="rounded-[6px]"
                    value={`${option.label} ${option.value}`}
                    data-checked={option.value === value}
                    onSelect={() => {
                      onValueChange(option.value);
                      setOpen(false);
                    }}
                  >
                    {option.icon}
                    <span className="truncate">{option.label}</span>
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

export { Select };
