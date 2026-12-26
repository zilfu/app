import { format, startOfToday } from "date-fns";
import { CalendarClockIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "../lib/utils";
import { Button } from "./button";
import { Calendar } from "./calendar";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { ScrollArea } from "./scroll-area";

interface DateTimePickerProps {
  value: Date | undefined;
  onChange: (date: Date | undefined) => void;
  placeholder?: string;
  invalid?: boolean;
  /** The id of the text that explains the error. */
  describedBy?: string;
  /** The minutes between two options. */
  minuteStep?: number;
  /** Whether days before today can be selected. */
  allowPast?: boolean;
  disabled?: boolean;
  /** The height of the trigger, as for Button. */
  size?: "sm" | "default" | "lg";
  defaultOpen?: boolean;
  className?: string;
}

const hours = Array.from({ length: 24 }, (_, i) => {
  return i;
});

/** Focus the panel, because a focus ring on its first button looks like a selection. */
function focusPanel(event: Event) {
  event.preventDefault();

  if (event.currentTarget instanceof HTMLElement) {
    event.currentTarget.focus();
  }
}

export function DateTimePicker({
  value,
  onChange,
  placeholder = "Pick a date and time",
  invalid,
  describedBy,
  minuteStep = 1,
  allowPast = false,
  disabled,
  size = "default",
  defaultOpen = false,
  className,
}: DateTimePickerProps) {
  const [open, setOpen] = useState(defaultOpen);
  const containerRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef<HTMLDivElement>(null);

  const minutes = Array.from({ length: Math.ceil(60 / minuteStep) }, (_, i) => {
    return i * minuteStep;
  });

  // Scroll to the selected time.
  useEffect(() => {
    if (!open) {
      return;
    }

    const frame = requestAnimationFrame(() => {
      timeRef.current?.querySelectorAll("[data-active=true]").forEach((el) => {
        const viewport = el.closest("[data-slot=scroll-area-viewport]");

        if (viewport instanceof HTMLElement && el instanceof HTMLElement) {
          viewport.scrollTop = el.offsetTop - viewport.clientHeight / 2 + el.clientHeight / 2;
        }
      });
    });

    return () => {
      cancelAnimationFrame(frame);
    };
  }, [open]);

  const handleDateSelect = (date: Date | undefined) => {
    if (!date) {
      return;
    }

    const next = new Date(date);

    if (value) {
      next.setHours(value.getHours(), value.getMinutes());
    }

    onChange(next);
  };

  const handleTimeChange = (type: "hour" | "minute", val: number) => {
    const next = new Date(value ?? new Date());

    if (type === "hour") {
      next.setHours(val);
    } else {
      next.setMinutes(val);
    }

    next.setSeconds(0, 0);
    onChange(next);
  };

  const column = (
    label: string,
    items: number[],
    current: number | undefined,
    type: "hour" | "minute",
  ) => {
    return (
      <div className="min-h-0 flex flex-col">
        <span className="h-14 text-xs flex shrink-0 items-center justify-center text-muted-foreground">
          {label}
        </span>
        <ScrollArea className="min-h-0 flex-1">
          <div
            role="listbox"
            aria-label={label}
            className="gap-0.5 px-1.5 pb-2 relative flex flex-col"
          >
            {items.map((item) => {
              const active = current === item;

              return (
                <Button
                  key={item}
                  type="button"
                  role="option"
                  aria-selected={active}
                  data-active={active}
                  variant="ghost"
                  className="font-normal w-full shrink-0 tabular-nums data-[active=true]:selected"
                  onClick={() => {
                    return handleTimeChange(type, item);
                  }}
                >
                  {String(item).padStart(2, "0")}
                </Button>
              );
            })}
          </div>
        </ScrollArea>
      </div>
    );
  };

  return (
    <div ref={containerRef} className={className}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size={size}
            disabled={disabled}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            className={cn(
              "w-full justify-start text-left gap-2 font-normal h-7 px-2.5 text-sm data-[size=sm]:h-6 data-[size=sm]:px-2 data-[size=sm]:text-xs data-[size=lg]:h-8 data-[size=lg]:px-3 [&_svg:not([class*='size-'])]:size-3.5 data-[size=sm]:[&_svg:not([class*='size-'])]:size-3 aria-expanded:translate-y-[2px] aria-expanded:shadow-none aria-invalid:shadow-ledge aria-invalid:focus-visible:shadow-[var(--ledge),var(--invalid-in)]",
              !value && "text-muted-foreground",
            )}
          >
            <CalendarClockIcon className="text-muted-foreground" />
            <span className="truncate tabular-nums">
              {value ? format(value, "EEE, MMM d, yyyy 'at' HH:mm") : placeholder}
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent
          container={containerRef.current}
          align="start"
          onOpenAutoFocus={focusPanel}
          className="gap-0 p-0 w-auto flex-row overflow-hidden"
        >
          <Calendar
            mode="single"
            selected={value}
            defaultMonth={value}
            onSelect={handleDateSelect}
            weekStartsOn={1}
            disabled={
              allowPast
                ? undefined
                : (date) => {
                    return date < startOfToday();
                  }
            }
          />
          <div className="w-32 relative border-l">
            <div ref={timeRef} className="inset-0 absolute grid grid-cols-2 divide-x">
              {column("Hour", hours, value?.getHours(), "hour")}
              {column("Min", minutes, value?.getMinutes(), "minute")}
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
