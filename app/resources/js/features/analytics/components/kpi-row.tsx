import { InfoIcon } from "lucide-react";
import { useMemo } from "react";
import { formatMetricLabel, formatMetricValue } from "@/shared/platforms/metrics";
import { platformNetworkName } from "@/shared/platforms/registry";
import { ANALYTICS_CHART_COLOR, ANALYTICS_SHARE_CHART_COLOR } from "../domain/chart-style";
import { formatChange, formatRate, reasonLabel, servesValue } from "../domain/format";
import { chartOptions, hasReading, seriesValue } from "../domain/series";
import { shareAvatarUrl } from "../domain/share-image";
import type { AccountReport, MetricStatus, ReportInteractions } from "../types";
import { SeriesChart } from "./series-chart";
import { ShareChartDialog } from "./share-chart-dialog";
import { STAT_GRID, StatCard, type StatChange } from "./stat-card";

function toChange(
  value: number | null,
  unit: "percent" | "percentage_points",
  status: MetricStatus,
): StatChange | null {
  if (!servesValue(status) || value === null || value === 0) {
    return null;
  }

  return {
    text: formatChange(value, unit),
    direction: value > 0 ? "up" : "down",
    arrow: true,
  };
}

/**
 * Explain how the interactions of this range were counted.
 *
 * "mixed" doesn't list the metrics, because the platform's total already includes the
 * others.
 */
function interactionsDetail(interactions: ReportInteractions): string {
  if (interactions.source === "native") {
    return "Reported by the platform as a single figure.";
  }

  if (interactions.source === "mixed") {
    return "Reported by the platform for some of these posts; summed from the interaction metrics for the rest.";
  }

  return `Summed from ${interactions.components.map(formatMetricLabel).join(", ")}.`;
}

/** The headline figures. A metric that was never collected shows a dash instead of zero. */
export function KpiRow({ report }: { report: AccountReport }) {
  const points = report.series?.points ?? [];
  const color = ANALYTICS_CHART_COLOR;

  /** The metrics with a chart, by key. */
  const chartable = useMemo(() => {
    const map = new Map<string, { label: string; value: number | null }>();

    for (const option of chartOptions(report)) {
      map.set(option.key, { label: option.label, value: option.value });
    }

    return map;
  }, [report]);

  const chartFor = (key: string) => {
    return chartable.has(key) ? (
      <SeriesChart
        points={points}
        metricKey={key}
        label={chartable.get(key)?.label ?? key}
        color={color}
        variant="area"
        /** A day without posts is a real zero, unlike a metric that couldn't be collected. */
        zeroFillQuietDays
      />
    ) : null;
  };

  const definitions = useMemo(() => {
    const map = new Map<string, string>();

    for (const metric of report.metrics) {
      if (metric.scope === "post" && !map.has(metric.key)) {
        map.set(metric.key, metric.definition);
      }
    }

    return map;
  }, [report.metrics]);

  const { totals, interactions, rates } = report;

  const shareAction = (key: string, label: string, value: string, change: StatChange | null) => {
    const hasSeries = hasReading(points, key);

    return (
      <ShareChartDialog
        image={{
          accountName: report.account.display_name,
          accountHandle: report.account.handler,
          avatarUrl: shareAvatarUrl(report.account),
          platformName: platformNetworkName(report.account.social),
          metricLabel: label,
          metricValue: value,
          trend: change,
          from: report.range.from,
          to: report.range.to,
          color: ANALYTICS_SHARE_CHART_COLOR,
          values: points.map((point) => {
            return seriesValue(point, key, hasSeries);
          }),
          variant: "area",
        }}
      />
    );
  };

  const headlineKeys = useMemo(() => {
    return new Set(
      totals.map((total) => {
        return total.key;
      }),
    );
  }, [totals]);

  /**
   * Only shown where the platform reports a total itself.
   *
   * This checks `native` and not `source`, which can change with the range.
   */
  const showInteractions = interactions !== null && interactions.native;

  if (totals.length === 0 && !showInteractions && rates.length === 0) {
    return null;
  }

  /** The charts of metrics that have no tile of their own. */
  const extras = [...chartable.entries()].filter(([key]) => {
    return !headlineKeys.has(key);
  });

  return (
    <div className="flex flex-col gap-4">
      <div className={STAT_GRID}>
        {totals.map((total) => {
          const value = servesValue(total.status) ? formatMetricValue(total.value) : "—";
          const change = toChange(total.change_pct, "percent", total.status);

          return (
            <StatCard
              key={total.key}
              label={total.label}
              value={value}
              definition={definitions.get(total.key) ?? total.label}
              change={change}
              action={
                servesValue(total.status)
                  ? shareAction(total.key, total.label, value, change)
                  : undefined
              }
              note={total.status === "ok" ? null : (reasonLabel(total.reason) ?? "Unavailable")}
              chart={servesValue(total.status) ? chartFor(total.key) : null}
            />
          );
        })}

        {extras.map(([key, option]) => {
          return (
            <StatCard
              key={key}
              label={option.label}
              value={formatMetricValue(option.value)}
              action={shareAction(key, option.label, formatMetricValue(option.value), null)}
              definition={definitions.get(key) ?? option.label}
              /** The report has no earlier period for these. */
              chart={chartFor(key)}
            />
          );
        })}

        {showInteractions && interactions !== null && (
          <StatCard
            label={interactions.label}
            value={servesValue(interactions.status) ? formatMetricValue(interactions.value) : "—"}
            definition={interactions.definition}
            detail={interactionsDetail(interactions)}
            change={toChange(interactions.change_pct, "percent", interactions.status)}
            action={
              servesValue(interactions.status)
                ? shareAction(
                    interactions.key,
                    interactions.label,
                    formatMetricValue(interactions.value),
                    toChange(interactions.change_pct, "percent", interactions.status),
                  )
                : undefined
            }
            note={
              interactions.status === "ok"
                ? null
                : (reasonLabel(interactions.reason) ?? "Unavailable")
            }
            chart={servesValue(interactions.status) ? chartFor(interactions.key) : null}
          />
        )}

        {rates.map((rate) => {
          return (
            <StatCard
              key={rate.key}
              label={rate.label}
              value={servesValue(rate.status) ? formatRate(rate.value) : "—"}
              definition={rate.definition}
              detail={
                rate.per_post_mean === null
                  ? `Pooled over ${rate.denominator_label ?? rate.denominator_key}.`
                  : `Pooled over the period. Averaged per post it is ${formatRate(rate.per_post_mean)}.`
              }
              change={toChange(rate.change_pp, "percentage_points", rate.status)}
              note={rate.status === "ok" ? null : (reasonLabel(rate.reason) ?? "Unavailable")}
            />
          );
        })}
      </div>

      {report.basis?.comparison_immature && (
        <p className="flex items-start gap-2 text-xs text-muted-foreground">
          <InfoIcon className="mt-0.5 size-3.5 shrink-0" />
          This range ends recently, so its posts have had less time to earn than the ones they are
          compared against. Expect the movement figures to read low.
        </p>
      )}
    </div>
  );
}
