/** The types of `App\Services\Analytics\Reporting\AccountReport`. */

export type MetricStatus = "ok" | "unavailable" | "paused";

export type MetricUnit = "people" | "events" | "actions" | "count" | "ratio";

export type MetricRole = "audience" | "interaction" | "amplification" | "click" | "audience_size";

export type MetricScope = "post" | "account";

export type CollectionState =
  | "ok"
  | "partial"
  | "unsupported"
  | "paused"
  | "disconnected"
  | "never_collected";

export type ReportAccount = {
  id: number;
  social: string;
  display_name: string;
  handler: string | null;
  avatar: string | null;
  disconnected_at: string | null;
};

export type ReportRange = {
  from: string;
  to: string;
  timezone: string;
  days: number;
  previous_from: string;
  previous_to: string;
};

export type ReportBasis = {
  series: string;
  values: string;
  note: string;
  comparison_immature: boolean;
};

export type ReportCollection = {
  state: CollectionState;
  reason: string | null;
  remedy: string | null;
  last_collected_at: string | null;
  cadence_hours: number;
  polling_window_days: number;
};

export type ReportCoverage = {
  posts_in_range: number;
  posts_imported: number;
  days_in_range: number;
  days_with_posts: number;
};

export type ReportMetric = {
  key: string;
  label: string;
  definition: string;
  unit: MetricUnit;
  accumulation: "cumulative" | "windowed" | "level";
  scope: MetricScope;
  role: MetricRole;
  window_days: number | null;
  headline: boolean;
  chartable: boolean;
  status: MetricStatus;
  reason: string | null;
  remedy: string | null;
};

/**
 * `previous` and `change_pct` are null for metrics over a rolling window, where two
 * periods can't be compared.
 */
export type ReportTotal = {
  key: string;
  label: string;
  unit: MetricUnit;
  value: number | null;
  previous: number | null;
  change_pct: number | null;
  change_unit: "percent";
  status: MetricStatus;
  reason: string | null;
  remedy: string | null;
};

/**
 * `native` is whether the platform reports a total itself.
 *
 * `source` is how this range was counted. It is "mixed" when only some posts have that
 * total. The `components` then include both the total and its parts, so don't add them
 * up.
 */
export type ReportInteractions = {
  key: string;
  label: string;
  definition: string;
  native: boolean;
  source: "native" | "summed" | "mixed";
  components: string[];
  value: number | null;
  previous: number | null;
  change_pct: number | null;
  change_unit: "percent";
  status: MetricStatus;
  reason: string | null;
  remedy: string | null;
};

export type ReportRate = {
  key: string;
  label: string;
  definition: string;
  numerator_key: string;
  denominator_key: string;
  denominator_label: string | null;
  denominator_unit: MetricUnit | null;
  basis: string;
  value: number | null;
  per_post_mean: number | null;
  previous: number | null;
  change_pp: number | null;
  change_unit: "percentage_points";
  status: MetricStatus;
  reason: string | null;
  remedy: string | null;
};

/**
 * `values` is null when nothing was published that day. A single metric is null when it
 * couldn't be collected.
 */
export type ReportSeriesPoint = {
  date: string;
  posts: number;
  values: Record<string, number | null> | null;
};

export type ReportSeries = {
  basis: string;
  values: string;
  note: string;
  interval: string;
  timezone: string;
  metrics: string[];
  points: ReportSeriesPoint[];
};

export type AudiencePoint = {
  date: string;
  values: Record<string, number>;
};

export type ReportAudience = {
  supported: boolean;
  metrics: string[];
  points: AudiencePoint[];
  labels?: Record<string, string>;
  latest?: AudiencePoint | null;
  change?: Record<string, number>;
};

export type AccountReport = {
  contract: string;
  account: ReportAccount;
  range: ReportRange;
  basis: ReportBasis | null;
  collection: ReportCollection;
  coverage: ReportCoverage | null;
  metrics: ReportMetric[];
  headline_metric: string | null;
  totals: ReportTotal[];
  interactions: ReportInteractions | null;
  rates: ReportRate[];
  series: ReportSeries | null;
  audience: ReportAudience;
};

/** The types of `App\Services\Analytics\Reporting\PostList`. */

export type SortDirection = "asc" | "desc";

/** A column to sort by. When it can't be sorted, `reason` says why. */
export type PostSortOption = {
  key: string;
  label: string;
  sortable: boolean;
  reason: string | null;
};

/** One of the account's metrics, with its status. */
export type PostColumn = {
  key: string;
  label: string;
  definition: string;
  unit: MetricUnit;
  headline: boolean;
  status: MetricStatus;
  reason: string | null;
};

export type PostMetricValue = {
  value: number | null;
  status: MetricStatus;
  reason: string | null;
};

export type PostRow = {
  post_id: number;
  published_at: string | null;
  permalink: string | null;
  imported: boolean;
  /** Empty when the post has no caption. */
  excerpt: string;
  thumbnail: string | null;
  /** By metric. The value is null when it couldn't be collected. */
  metrics: Record<string, PostMetricValue>;
  /**
   * `total` and `components` are null when a metric behind the score couldn't be
   * collected.
   */
  interactions: {
    total: number | null;
    source: "native" | "summed";
    components: Record<string, number> | null;
    status: MetricStatus;
    reason: string | null;
  };
};

export type AccountPosts = {
  contract: string;
  account: ReportAccount;
  range: ReportRange;
  collection: ReportCollection;
  sort: {
    key: string;
    direction: SortDirection;
    options: PostSortOption[];
  };
  columns: PostColumn[];
  data: PostRow[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
};

/** A report link for a client. */
export type SharedReport = {
  id: number;
  title: string | null;
  url: string;
  account_ids: number[] | null;
  range_mode: "rolling" | "fixed";
  rolling_days: number | null;
  starts_on: string | null;
  ends_on: string | null;
  view_count: number;
  created_at: string | null;
};
