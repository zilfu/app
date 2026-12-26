import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@zilfu/design/chart";
import { useId, useMemo } from "react";
import { Area, ComposedChart, XAxis, YAxis } from "recharts";
import { formatShortDate } from "@/shared/lib/dates";
import { anchorsAtZero, hasReading, seriesValue, type SeriesVariant } from "../domain/series";

export type SeriesPoint = { date: string; values: Record<string, number | null> | null };

/**
 * A metric's chart, for a card.
 *
 * It has no axes, because the card shows the figure and the tooltip shows each day.
 */
export function SeriesChart({
  points,
  metricKey,
  label,
  color,
  variant,
  connectNulls = false,
  zeroFillQuietDays = false,
}: {
  points: SeriesPoint[];
  metricKey: string;
  label: string;
  color: string;
  variant: SeriesVariant;
  connectNulls?: boolean;
  zeroFillQuietDays?: boolean;
}) {
  /** Unique for each chart, because the gradients share one document. */
  const gradientId = useId();

  const data = useMemo(() => {
    return points.map((point) => {
      return {
        date: point.date,
        value: seriesValue(point, metricKey, zeroFillQuietDays),
      };
    });
  }, [points, metricKey, zeroFillQuietDays]);

  /** Check the report, because the plotted values may be filled with zeros. */
  if (!hasReading(points, metricKey)) {
    return null;
  }

  const nonNull = data.filter((point) => {
    return point.value !== null;
  }).length;

  /** A line needs two points, so dots show the days between two gaps. */
  const dot = (!connectNulls && nonNull < data.length) || nonNull < 2 ? { r: 2 } : false;

  const config = { value: { label, color } };

  return (
    <ChartContainer config={config} className="h-16 w-full">
      {/* Don't add a ResponsiveContainer. ChartContainer has one, and two collapse to no
          height. */}
      <ComposedChart data={data} margin={{ top: 4, right: 2, bottom: 0, left: 2 }}>
        {/** The tooltip takes its date from this hidden axis. */}
        <XAxis dataKey="date" hide />
        <YAxis hide domain={anchorsAtZero(variant) ? [0, "auto"] : ["auto", "auto"]} />
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent labelFormatter={formatShortDate} />}
        />
        {/**
         * Keep these out of a fragment. Recharts doesn't look inside one with React 19,
         * and would draw nothing.
         */}
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.3} />
            <stop offset="100%" stopColor={color} stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <Area
          dataKey="value"
          name={label}
          type="monotone"
          stroke={color}
          strokeWidth={1.5}
          fill={`url(#${gradientId})`}
          baseValue={variant === "line" ? "dataMin" : 0}
          dot={dot}
          activeDot={{ r: 3 }}
          connectNulls={connectNulls}
        />
      </ComposedChart>
    </ChartContainer>
  );
}
