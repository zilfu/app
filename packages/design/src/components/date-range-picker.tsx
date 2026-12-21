import { differenceInCalendarDays, format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { useEffect, useState } from "react";
import type { DateRange } from "react-day-picker";
import { monthToDate, parseDay, presetRange, upcomingRange, weekToDate } from "../lib/date-range";
import { cn } from "../lib/utils";
import { Button } from "./button";
import { Calendar } from "./calendar";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

export interface SelectedDateRange {
  from: string;
  to: string;
}

interface Props extends SelectedDateRange {
  timezone: string;
  onChange: (range: SelectedDateRange) => void;
  maxDate?: string;
  className?: string;
  size?: "sm" | "default" | "lg";
  align?: "start" | "center" | "end";
  includeFuturePresets?: boolean;
  defaultOpen?: boolean;
}

const PAST_PRESETS: Array<{
  label: string;
  range: (timezone: string) => SelectedDateRange;
}> = [
  {
    label: "Last 7 days",
    range: (timezone) => {
      return presetRange(7, timezone);
    },
  },
  {
    label: "Last 30 days",
    range: (timezone) => {
      return presetRange(30, timezone);
    },
  },
  {
    label: "Last 90 days",
    range: (timezone) => {
      return presetRange(90, timezone);
    },
  },
];

const CALENDAR_PRESETS: Array<{
  label: string;
  range: (timezone: string) => SelectedDateRange;
}> = [
  { label: "This week", range: weekToDate },
  { label: "This month", range: monthToDate },
];

const FUTURE_PRESETS: Array<{
  label: string;
  range: (timezone: string) => SelectedDateRange;
}> = [
  {
    label: "Next 7 days",
    range: (timezone) => {
      return upcomingRange(7, timezone);
    },
  },
  {
    label: "Next 30 days",
    range: (timezone) => {
      return upcomingRange(30, timezone);
    },
  },
];

/**
 * Focus the panel, not its first button: a ring on a preset or the
 * previous-month arrow reads as a selection. Tab still walks into it.
 */
function focusPanel(event: Event) {
  event.preventDefault();

  if (event.currentTarget instanceof HTMLElement) {
    event.currentTarget.focus();
  }
}

function formatRangeLabel(from: Date, to: Date): string {
  return `${format(from, "LLL d, y")} – ${format(to, "LLL d, y")}`;
}

export function DateRangePicker({
  from,
  to,
  timezone,
  onChange,
  maxDate,
  className,
  size = "default",
  align = "start",
  includeFuturePresets = false,
  defaultOpen = false,
}: Props) {
  const [open, setOpen] = useState(defaultOpen);

  const [range, setRange] = useState<DateRange | undefined>({
    from: parseDay(from),
    to: parseDay(to),
  });

  useEffect(() => {
    setRange({ from: parseDay(from), to: parseDay(to) });
  }, [from, to]);

  const commit = (selected: SelectedDateRange) => {
    setRange({ from: parseDay(selected.from), to: parseDay(selected.to) });
    setOpen(false);
    onChange(selected);
  };

  const onApply = () => {
    if (range?.from && range.to) {
      commit({
        from: format(range.from, "yyyy-MM-dd"),
        to: format(range.to, "yyyy-MM-dd"),
      });
    }
  };

  const selectedFrom = range?.from ? format(range.from, "yyyy-MM-dd") : undefined;
  const selectedTo = range?.to ? format(range.to, "yyyy-MM-dd") : undefined;

  const renderPreset = (preset: {
    label: string;
    range: (timezone: string) => SelectedDateRange;
  }) => {
    const presetDates = preset.range(timezone);
    const active = presetDates.from === selectedFrom && presetDates.to === selectedTo;

    return (
      <Button
        key={preset.label}
        type="button"
        variant="ghost"

        aria-pressed={active}
        className="font-normal justify-start text-muted-foreground hover:text-foreground aria-pressed:translate-y-[2px] aria-pressed:border-foreground/10 aria-pressed:bg-foreground/7 aria-pressed:text-foreground aria-pressed:shadow-none aria-pressed:hover:bg-foreground/10"
        onClick={() => {
          return commit(presetDates);
        }}
      >
        {preset.label}
      </Button>
    );
  };

  const days =
    range?.from && range.to ? differenceInCalendarDays(range.to, range.from) + 1 : undefined;

  const label = range?.from && range.to ? formatRangeLabel(range.from, range.to) : "Select range";
  const latestSelectable = maxDate ? parseDay(maxDate) : undefined;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size={size}
          aria-label={`Date range (${timezone}): ${label}`}
          className={cn(
            "justify-start text-left gap-2 rounded-lg font-normal h-7 px-2.5 text-sm data-[size=sm]:h-6 data-[size=sm]:px-2 data-[size=sm]:text-xs data-[size=lg]:h-8 data-[size=lg]:px-3 [&_svg:not([class*='size-'])]:size-3.5 data-[size=sm]:[&_svg:not([class*='size-'])]:size-3 aria-expanded:translate-y-[2px] aria-expanded:shadow-none aria-invalid:shadow-ledge aria-invalid:focus-visible:shadow-[var(--ledge),var(--invalid-in)]",
            !range && "text-muted-foreground",
            className,
          )}
        >
          <CalendarIcon className="text-muted-foreground" />
          <span className="truncate">{label}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="gap-0 p-0 sm:flex-row flex w-auto flex-col"
        align={align}
        onOpenAutoFocus={focusPanel}
      >
        <div className="gap-0.5 p-2 sm:w-36 sm:border-r sm:border-b-0 flex flex-col border-b">
          {PAST_PRESETS.map((preset) => {
            return renderPreset(preset);
          })}
          {includeFuturePresets && (
            <>
              <div className="-mx-2 my-1.5 h-px bg-border" />
              {FUTURE_PRESETS.map((preset) => {
                return renderPreset(preset);
              })}
              <div className="-mx-2 my-1.5 h-px bg-border" />
            </>
          )}
          {CALENDAR_PRESETS.map((preset) => {
            return renderPreset(preset);
          })}
        </div>
        <div className="flex flex-col">
          <Calendar
            mode="range"
            defaultMonth={range?.from}
            selected={range}
            onSelect={setRange}
            numberOfMonths={2}
            weekStartsOn={1}
            disabled={
              latestSelectable
                ? (date) => {
                    return date > latestSelectable;
                  }
                : undefined
            }
          />
          <div className="gap-2 p-3 flex items-center justify-end border-t">
            <span className="text-xs mr-auto text-muted-foreground tabular-nums">
              {days
                ? `${days} ${days === 1 ? "day" : "days"} · ${timezone.replace(/_/g, " ")}`
                : "Pick a start and an end day"}
            </span>
            <Button
              type="button"
              variant="ghost"

              onClick={() => {
                return setOpen(false);
              }}
            >
              Cancel
            </Button>
            <Button type="button" disabled={!range?.from || !range.to} onClick={onApply}>
              Set range
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
