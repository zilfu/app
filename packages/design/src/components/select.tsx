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

/** More options than this get a search field. */
const SEARCH_THRESHOLD = 8;

/**
 * A dropdown for a single choice, with a search field for long lists.
 *
 * Inside a Sheet or a Dialog, the list renders within it, so that it can scroll.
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
  /** Whether to show the search field. Defaults to long lists only. */
  searchable?: boolean;
  searchPlaceholder?: string;
  /** Replaces the icon and the label on the trigger. */
  renderValue?: (option: SelectOption) => React.ReactNode;
  align?: "start" | "center" | "end";
  /** Whether the list starts open, for docs and tests. */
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
            "justify-between gap-2 font-normal h-7 px-2.5 text-sm data-[size=sm]:h-6 data-[size=sm]:px-2 data-[size=sm]:text-xs data-[size=lg]:h-8 data-[size=lg]:px-3 [&_svg:not([class*='size-'])]:size-3.5 data-[size=sm]:[&_svg:not([class*='size-'])]:size-3 aria-expanded:translate-y-[2px] aria-expanded:shadow-none aria-invalid:shadow-ledge aria-invalid:focus-visible:shadow-[var(--ledge),var(--invalid-in)]",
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
        {/* 6px corners run parallel to the panel's 10px, with a 4px gap. */}
        <Command className="rounded-lg!">
          {withSearch && <CommandInput placeholder={searchPlaceholder} />}
          <CommandList className="max-h-64">
            <CommandEmpty>Nothing found.</CommandEmpty>
            <CommandGroup className="py-0">
              {options.map((option) => {
                return (
                  <CommandItem
                    key={option.value}
                    className="rounded-sm"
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
