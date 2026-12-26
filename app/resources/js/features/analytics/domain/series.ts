import type { AccountReport, ReportMetric, ReportSeriesPoint } from "../types";
import { servesValue } from "./format";

/** A metric that can be charted, with its total. */
export type ChartOption = {
  key: string;
  label: string;
  value: number | null;
};

/**
 * Sum a metric over the days of the chart.
 *
 * The result is null when the metric was never collected, and 0 when nothing was
 * published.
 */
export function seriesTotal(points: ReportSeriesPoint[], key: string): number | null {
  let total: number | null = null;
  let quiet = points.length > 0;

  for (const point of points) {
    if (point.values === null) {
      continue;
    }

    quiet = false;

    const value = point.values[key];

    if (value === undefined || value === null) {
      continue;
    }

    total = (total ?? 0) + value;
  }

  return total ?? (quiet ? 0 : null);
}

/** Get the metrics that can be charted, without the ones that were never collected. */
export function chartOptions(report: AccountReport): ChartOption[] {
  const byKey = new Map<string, ReportMetric>();

  for (const metric of report.metrics) {
    if (metric.scope === "post" && !byKey.has(metric.key)) {
      byKey.set(metric.key, metric);
    }
  }

  const points = report.series?.points ?? [];

  return (report.series?.metrics ?? [])
    .filter((key) => {
      return servesValue(byKey.get(key)?.status ?? "ok");
    })
    .map((key) => {
      return {
        key,
        label: byKey.get(key)?.label ?? key,
        value: seriesTotal(points, key),
      };
    });
}

/**
 * "area" is for what each day's posts earned, where an empty day is a real zero. "line"
 * is for a level such as followers.
 */
export type SeriesVariant = "line" | "area";

/**
 * Determine if the y-axis starts at zero. An area is misleading without it, but a line
 * needs its own scale to show small changes.
 */
export function anchorsAtZero(variant: SeriesVariant): boolean {
  return variant === "area";
}

/**
 * Get a day's value, or null for a gap.
 *
 * A day without `values` had no posts, so `zeroFillQuietDays` may show it as zero. A null
 * inside `values` wasn't collected, and always stays a gap.
 */
export function seriesValue(
  point: { values: Record<string, number | null> | null },
  key: string,
  zeroFillQuietDays = false,
): number | null {
  if (point.values === null) {
    return zeroFillQuietDays ? 0 : null;
  }

  return point.values[key] ?? null;
}

/** Determine if any day has a reading. */
export function hasReading(
  points: { values: Record<string, number | null> | null }[],
  key: string,
): boolean {
  return points.some((point) => {
    return seriesValue(point, key) !== null;
  });
}
