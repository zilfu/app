import type { MetricStatus, SortDirection } from "../types";

/** The props that change with the account or the dates. */
export const ANALYTICS_RELOAD_PROPS = ["account_id", "from", "to", "report", "posts"];

/** The props that change with the sort or the page. */
export const POSTS_RELOAD_PROPS = ["posts"];

/** The sort and the page of the posts table, as stored in the URL. */
export type PostsView = {
  accountId: number;
  from: string;
  to: string;
  sort: string;
  direction: SortDirection;
  page: number;
};

export function postsParams(view: PostsView): Record<string, string> {
  return {
    account_id: String(view.accountId),
    from: view.from,
    to: view.to,
    sort: view.sort,
    dir: view.direction,
    page: String(view.page),
  };
}

export function postsUrl(view: PostsView): string {
  return `/analytics?${new URLSearchParams(postsParams(view)).toString()}`;
}

/**
 * Get the sort from the URL, to keep it when the dates change.
 *
 * The page isn't kept, because the new range may not have it.
 */
export function carriedSort(search: string): Record<string, string> {
  const params = new URLSearchParams(search);
  const sort = params.get("sort");
  const direction = params.get("dir");

  return {
    ...(sort ? { sort } : {}),
    ...(direction ? { dir: direction } : {}),
  };
}

export function exportUrl(from?: string, to?: string, accountId?: number | null): string {
  const params = new URLSearchParams();

  if (from && to) {
    params.set("from", from);
    params.set("to", to);
  }

  if (accountId != null) {
    params.set("account_id", String(accountId));
  }

  const query = params.toString();

  return query ? `/analytics/export?${query}` : "/analytics/export";
}

/** The text for each reason that a metric is missing. */
const REASONS: Record<string, string> = {
  permission_missing: "This connection is missing the permission it needs.",
  metric_deprecated: "The platform stopped reporting it.",
  social_disabled: "Collection is paused for this network.",
  not_supported: "This account doesn't report it.",
  not_collected_yet: "Nothing has been collected yet.",
};

export function reasonLabel(reason: string | null | undefined): string | null {
  if (!reason) {
    return null;
  }

  return REASONS[reason] ?? reason.replace(/_/g, " ");
}

/** Determine if a status has a number to show. Mirrors MetricStatus::servesValue(). */
export function servesValue(status: MetricStatus): boolean {
  return status !== "unavailable";
}

/** A rate is already a percentage; a null one is a rate we refuse to guess at. */
export function formatRate(value: number | null): string {
  return value === null ? "—" : `${value.toFixed(2)}%`;
}

/** Format a change, as a percentage for counts and in percentage points for rates. */
export function formatChange(value: number, unit: "percent" | "percentage_points"): string {
  const magnitude = Math.abs(value);

  return unit === "percentage_points"
    ? `${magnitude.toFixed(2)} pp`
    : `${magnitude >= 100 ? Math.round(magnitude) : magnitude.toFixed(1)}%`;
}
