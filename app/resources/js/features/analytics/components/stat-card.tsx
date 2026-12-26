import { Button } from "@zilfu/design/button";
import { Card } from "@zilfu/design/card";
import { Tooltip, TooltipContent, TooltipItem, TooltipTrigger } from "@zilfu/design/tooltip";
import { InfoIcon, MoveDownRightIcon, MoveUpRightIcon } from "lucide-react";
import { cn } from "@/shared/lib/utils";

export type StatChange = {
  text: string;
  direction: "up" | "down";
  /** Whether to show an arrow. Absolute changes have a sign already. */
  arrow?: boolean;
};

/** The grid of every block of figures. */
export const STAT_GRID = "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3";

/** A figure with its change, and an optional explanation. */
export function StatCard({
  label,
  value,
  change,
  action,
  definition,
  detail,
  note,
  chart,
}: {
  label: string;
  value: string;
  change?: StatChange | null;
  /** A small button, such as one to export the chart. */
  action?: React.ReactNode;
  /** The text of the tooltip. */
  definition?: string | null;
  /** How the figure was calculated, for the tooltip. */
  detail?: string | null;
  /** Why the figure is missing or outdated. Also names the tooltip's button. */
  note?: string | null;
  /** The metric's chart, if it has one. */
  chart?: React.ReactNode;
}) {
  return (
    <Card className="gap-2 p-4 text-left">
      <span className="flex items-start justify-between gap-2">
        <span className="eyebrow text-muted-foreground">{label}</span>

        <span className="flex items-center gap-2.5">
          {action}
          {(definition || note) && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={note ? `${label}: ${note}` : `What ${label} counts`}
                  className={cn(
                    "-m-1",
                    note ? "text-muted-foreground" : "text-muted-foreground/60",
                  )}
                >
                  <InfoIcon />
                </Button>
              </TooltipTrigger>
              <TooltipContent rich side="bottom">
                <TooltipItem term={label}>
                  {definition && <span>{definition}</span>}
                  {note ? <span>{note}</span> : detail && <span>{detail}</span>}
                </TooltipItem>
              </TooltipContent>
            </Tooltip>
          )}
        </span>
      </span>

      <span className="flex items-baseline gap-2">
        <span className="font-mono text-2xl leading-none font-semibold tabular-nums">{value}</span>
        {change && (
          <span
            className={`inline-flex items-center gap-0.5 text-xs font-medium tabular-nums ${
              change.direction === "up"
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-red-600 dark:text-red-400"
            }`}
          >
            {change.arrow &&
              (change.direction === "up" ? (
                <MoveUpRightIcon className="size-3" />
              ) : (
                <MoveDownRightIcon className="size-3" />
              ))}
            {change.text}
          </span>
        )}
      </span>

      {chart}
    </Card>
  );
}
