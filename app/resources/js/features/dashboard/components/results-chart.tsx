import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@zilfu/design/chart";
import { useId } from "react";
import { Area, ComposedChart, XAxis, YAxis } from "recharts";
import { formatShortDate } from "@/shared/lib/dates";
import type { ResultFigure } from "../types";

const COLOR = "var(--primary)";

/**
 * A figure for each day.
 *
 * Earnings start at zero. Followers don't, because their changes would be invisible, and
 * a missing day is bridged.
 */
export function ResultsChart({ figure, className }: { figure: ResultFigure; className?: string }) {
  const gradientId = useId();
  const isLevel = figure.kind === "level";

  const readings = figure.points.filter(({ value }) => {
    return value !== null;
  }).length;

  // A single reading between two gaps needs a dot to be visible.
  const hasLoneReadings = readings < 2 || (!isLevel && readings < figure.points.length);

  return (
    <ChartContainer config={{ value: { label: figure.label, color: COLOR } }} className={className}>
      <ComposedChart data={figure.points} margin={{ top: 6, right: 2, bottom: 0, left: 2 }}>
        {/* The tooltip takes its date from this hidden axis. */}
        <XAxis dataKey="date" hide />
        <YAxis hide domain={isLevel ? ["auto", "auto"] : [0, "auto"]} />
        <ChartTooltip content={<ChartTooltipContent labelFormatter={formatShortDate} />} />
        {/* Keep this out of a fragment, where recharts wouldn't find the Area. */}
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={COLOR} stopOpacity={0.2} />
            <stop offset="100%" stopColor={COLOR} stopOpacity={0} />
          </linearGradient>
        </defs>
        <Area
          dataKey="value"
          name={figure.label}
          type="monotone"
          stroke={COLOR}
          strokeWidth={2}
          fill={`url(#${gradientId})`}
          baseValue={isLevel ? "dataMin" : 0}
          dot={hasLoneReadings ? { r: 2 } : false}
          activeDot={{ r: 4 }}
          connectNulls={isLevel}
        />
      </ComposedChart>
    </ChartContainer>
  );
}
