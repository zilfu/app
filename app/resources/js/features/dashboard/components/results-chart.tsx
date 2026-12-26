import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@zilfu/design/chart";
import { useId } from "react";
import { Area, ComposedChart, XAxis, YAxis } from "recharts";
import { formatShortDate } from "@/shared/lib/dates";
import type { ResultFigure } from "../types";

const COLOR = "var(--primary)";

/**
 * One figure, day by day.
 *
 * What the days earned stands on zero, so its height can be read. Followers do
 * not: 1,230 growing to 1,296 is a flat line on an axis that starts at zero.
 * They are also only read once a day at best, so a missed day is bridged, where
 * a missing number in the other two is left as the gap it is.
 */
export function ResultsChart({ figure, className }: { figure: ResultFigure; className?: string }) {
  const gradientId = useId();
  const isLevel = figure.kind === "level";

  const readings = figure.points.filter(({ value }) => {
    return value !== null;
  }).length;

  // A reading with a gap on both sides has no line through it to be seen by.
  const hasLoneReadings = readings < 2 || (!isLevel && readings < figure.points.length);

  return (
    <ChartContainer config={{ value: { label: figure.label, color: COLOR } }} className={className}>
      <ComposedChart data={figure.points} margin={{ top: 6, right: 2, bottom: 0, left: 2 }}>
        {/* Hidden, but the tooltip takes its date from it. */}
        <XAxis dataKey="date" hide />
        <YAxis hide domain={isLevel ? ["auto", "auto"] : [0, "auto"]} />
        <ChartTooltip content={<ChartTooltipContent labelFormatter={formatShortDate} />} />
        {/* Beside the Area and not in a fragment with it: recharts would not find the Area there. */}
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
