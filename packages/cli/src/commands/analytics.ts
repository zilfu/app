import type {
  AccountPostsResource,
  AccountReportResource,
  AccountReportSummaryResource,
} from "@zilfu/sdk";
import { defineCommand } from "citty";
import { print } from "../output";
import { clientFor, globalArgs, guard, toDate, toId, toSpaceId, wantsJson } from "./_shared";

type Args = Record<string, unknown>;

/** Mirrors PostList::MIN_PER_PAGE and MAX_PER_PAGE. */
const MIN_PER_PAGE = 10;
const MAX_PER_PAGE = 100;

const NUMBER = new Intl.NumberFormat("en-US");

/** Format a metric. Null means that it couldn't be collected, so it isn't shown as 0. */
function formatValue(value: number | null | undefined): string {
  return value === null || value === undefined ? "-" : NUMBER.format(value);
}

/** Format an absolute change, with its sign. */
function formatDelta(value: number | null | undefined): string {
  if (value === null || value === undefined) {
    return "-";
  }

  return `${value > 0 ? "+" : ""}${NUMBER.format(value)}`;
}

/** Format a change, in percent for counts and in percentage points for rates. */
function formatChange(value: number | null, unit: string): string {
  if (value === null) {
    return "-";
  }

  const sign = value > 0 ? "+" : "";

  if (unit === "percent") {
    return `${sign}${value}%`;
  }

  if (unit === "percentage_points") {
    return `${sign}${value} pp`;
  }

  return `${sign}${value} ${unit}`;
}

/** Format a rate, which the API returns as a percentage. */
function formatRate(value: number | null): string {
  return value === null ? "-" : `${value}%`;
}

interface Collection {
  state: string;
  reason: string | null;
  remedy: string | null;
  last_collected_at: string | null;
  cadence_hours: number;
  polling_window_days: number;
}

/** Format a status, with its reason. */
function formatStatus(status: string, reason: string | null): string {
  return reason ? `${status} (${reason})` : status;
}

function formatCollection(collection: Collection): string {
  return formatStatus(collection.state, collection.reason);
}

function describeCollection(collection: Collection): string {
  const parts = [
    formatCollection(collection),
    `last collected ${collection.last_collected_at ?? "never"}`,
    `every ${collection.cadence_hours}h over ${collection.polling_window_days} days`,
  ];

  if (collection.remedy) {
    parts.push(`remedy: ${collection.remedy}`);
  }

  return parts.join(", ");
}

interface Account {
  id: number;
  social: string;
  display_name: string;
  handler: string | null;
}

function formatAccount(account: Account): string {
  const handle = account.handler ? ` @${account.handler}` : "";

  return `${account.display_name}${handle} (${account.social}, id ${account.id})`;
}

interface Range {
  from: string;
  to: string;
  timezone: string;
  days: number;
}

/** Format the range from the response, because the API may have changed the requested one. */
function formatRange(range: Range): string {
  return `${range.from} to ${range.to} (${range.days} days, ${range.timezone})`;
}

/** Shorten a text to a single line, for tables. */
function oneLine(text: string, max: number): string {
  const flat = text.replace(/\s+/g, " ").trim();

  return flat.length > max ? `${flat.slice(0, max - 3)}...` : flat;
}

function heading(title: string): void {
  process.stdout.write(`\n${title}\n\n`);
}

/** Get the requested range. Without one, the API uses its default. */
function windowQuery(args: Args): { from?: string; to?: string } {
  const query: { from?: string; to?: string } = {};

  if (args["from"] !== undefined) {
    query.from = toDate(args["from"], "from");
  }

  if (args["to"] !== undefined) {
    query.to = toDate(args["to"], "to");
  }

  return query;
}

/** Describe the requested range, because the summary doesn't return the one that was used. */
function describeWindow(query: { from?: string; to?: string }): string {
  if (query.from && query.to) {
    return `${query.from} to ${query.to} (requested)`;
  }

  if (query.from) {
    return `from ${query.from} (requested)`;
  }

  if (query.to) {
    return `up to ${query.to} (requested)`;
  }

  return "last 7 days in the organization timezone (API default)";
}

function toDir(value: unknown): "asc" | "desc" {
  const dir = String(value).toLowerCase();

  if (dir !== "asc" && dir !== "desc") {
    throw new Error(`Invalid --dir value: ${String(value)}\nUse asc or desc.`);
  }

  return dir;
}

/** Parse the page size, which the API refuses outside of its limits. */
function toPerPage(value: unknown): number {
  const perPage = Number(value);

  if (!Number.isInteger(perPage) || perPage < MIN_PER_PAGE || perPage > MAX_PER_PAGE) {
    throw new Error(
      `Invalid --per-page value: ${String(value)}\n` +
        `Use a whole number between ${MIN_PER_PAGE} and ${MAX_PER_PAGE}.`,
    );
  }

  return perPage;
}

function toPage(value: unknown): number {
  const page = Number(value);

  if (!Number.isInteger(page) || page < 1) {
    throw new Error(`Invalid --page value: ${String(value)}\nPages start at 1.`);
  }

  return page;
}

const windowArgs = {
  from: {
    type: "string",
    description: "Window start, e.g. 2026-07-01 (default: 6 days ago)",
  },
  to: {
    type: "string",
    description: "Window end, e.g. 2026-07-31 (default: today, organization timezone)",
  },
} as const;

const overview = defineCommand({
  meta: {
    name: "overview",
    description: "One analytics summary row per account in a space",
  },
  args: {
    ...globalArgs,
    space: { type: "string", required: true, description: "The space id" },
    ...windowArgs,
  },
  run: ({ args }) => {
    return guard(async () => {
      const space = toSpaceId(args["space"]);
      const query = windowQuery(args);
      const api = clientFor(args);

      const res = await api.analytics.list({ path: { space }, query });
      const summaries: AccountReportSummaryResource[] = res.data?.data ?? [];

      if (wantsJson(args)) {
        print(summaries, { json: true });

        return;
      }

      process.stdout.write(`Window  ${describeWindow(query)}\n\n`);

      if (summaries.length === 0) {
        process.stdout.write("No accounts in this space.\n");

        return;
      }

      // Only these columns mean the same on every platform.
      print(
        summaries.map((row) => {
          return {
            id: row.account.id,
            account: row.account.display_name,
            social: row.account.social,
            collection: formatCollection(row.collection),
            posts: formatValue(row.coverage?.posts_in_range),
            interactions: formatValue(row.interactions?.value),
            remedy: row.collection.remedy ?? "",
          };
        }),
        {
          columns: ["id", "account", "social", "collection", "posts", "interactions", "remedy"],
        },
      );

      // Listed per account, because the same metric can mean something else on another
      // platform.
      const totals = summaries.flatMap((row) => {
        return row.totals.map((total) => {
          return {
            account: row.account.display_name,
            metric: total.label,
            unit: total.unit,
            value: formatValue(total.value),
            previous: formatValue(total.previous),
            change: formatChange(total.change_pct, total.change_unit),
            note: total.reason ?? "",
          };
        });
      });

      if (totals.length > 0) {
        heading("Totals");
        print(totals, {
          columns: ["account", "metric", "unit", "value", "previous", "change", "note"],
        });
      }

      const rates = summaries.flatMap((row) => {
        return row.rates.map((rate) => {
          return {
            account: row.account.display_name,
            rate: rate.label,
            value: formatRate(rate.value),
            per_post: formatRate(rate.per_post_mean),
            previous: formatRate(rate.previous),
            change: formatChange(rate.change_pp, rate.change_unit),
            note: rate.reason ?? "",
          };
        });
      });

      if (rates.length > 0) {
        heading("Rates");
        print(rates, {
          columns: ["account", "rate", "value", "per_post", "previous", "change", "note"],
        });
      }
    });
  },
});

function printReport(report: AccountReportResource): void {
  const header: Record<string, string> = {
    account: formatAccount(report.account),
    range: formatRange(report.range),
    previous: `${report.range.previous_from} to ${report.range.previous_to}`,
    collection: describeCollection(report.collection),
    coverage: report.coverage
      ? `${report.coverage.posts_in_range} posts (${report.coverage.posts_imported} imported) on ${report.coverage.days_with_posts} of ${report.coverage.days_in_range} days`
      : "-",
    contract: report.contract,
  };

  if (report.basis) {
    header["basis"] = report.basis.comparison_immature
      ? `${report.basis.values} (comparison window is still maturing)`
      : report.basis.values;
    header["note"] = report.basis.note;
  }

  print(header);

  if (report.metrics.length === 0) {
    process.stdout.write(
      "\nThis platform has no analytics driver, so there is nothing to report.\n",
    );

    return;
  }

  if (report.totals.length > 0) {
    heading("Totals");
    print(
      report.totals.map((total) => {
        return {
          // The platform's own name, because the same key can count different things.
          metric: total.label,
          unit: total.unit,
          value: formatValue(total.value),
          previous: formatValue(total.previous),
          change: formatChange(total.change_pct, total.change_unit),
          note: total.reason ?? "",
        };
      }),
      {
        columns: ["metric", "unit", "value", "previous", "change", "note"],
      },
    );
  }

  const interactions = report.interactions;

  if (interactions) {
    heading(interactions.label);
    print({
      value: formatValue(interactions.value),
      previous: formatValue(interactions.previous),
      change: formatChange(interactions.change_pct, interactions.change_unit),
      // With a "mixed" source, adding up the components would count some of them twice.
      source: `${interactions.source}${interactions.native ? ", reported natively" : ""}`,
      components: interactions.components.join(", "),
      status: formatStatus(interactions.status, interactions.reason),
      definition: interactions.definition,
    });
  }

  if (report.rates.length > 0) {
    heading("Rates");
    print(
      report.rates.map((rate) => {
        return {
          rate: rate.label,
          value: formatRate(rate.value),
          per_post: formatRate(rate.per_post_mean),
          previous: formatRate(rate.previous),
          change: formatChange(rate.change_pp, rate.change_unit),
          over: rate.denominator_label ?? rate.denominator_key,
          note: rate.reason ?? "",
        };
      }),
      {
        columns: ["rate", "value", "per_post", "previous", "change", "over", "note"],
      },
    );
  }

  heading("Metrics");
  // A key can exist in two scopes, such as Facebook's `likes`.
  print(
    report.metrics.map((metric) => {
      return {
        key: metric.key,
        scope: metric.scope,
        label: metric.label,
        unit: metric.unit,
        role: metric.role,
        window: metric.window_days ?? "",
        status: metric.status,
        note: metric.reason ?? "",
      };
    }),
    {
      columns: ["key", "scope", "label", "unit", "role", "window", "status", "note"],
    },
  );

  const audience = report.audience;
  const latest = audience.latest;

  if (audience.supported && latest) {
    heading(`Audience (as of ${latest.date})`);
    print(
      audience.metrics.map((key) => {
        return {
          metric: audience.labels?.[key] ?? key,
          value: formatValue(latest.values[key]),
          // The latest value minus the first one in the range.
          change: formatDelta(audience.change?.[key]),
        };
      }),
      { columns: ["metric", "value", "change"] },
    );
  }

  const notes: Record<string, string> = {};

  const series = report.series;

  if (series) {
    const first = series.points.at(0);
    const last = series.points.at(-1);
    const span = first && last ? `, ${first.date} to ${last.date}` : "";

    notes["series"] =
      `${series.points.length} daily points${span}, values ${series.values} (${series.metrics.join(", ")}). Full series in --json.`;
  }

  if (Object.keys(notes).length > 0) {
    heading("Insights");
    print(notes);
  }
}

const account = defineCommand({
  meta: {
    name: "account",
    description: "The full analytics report for one connected account",
  },
  args: {
    ...globalArgs,
    space: { type: "string", required: true, description: "The space id" },
    account: { type: "string", required: true, description: "The account id" },
    ...windowArgs,
  },
  run: ({ args }) => {
    return guard(async () => {
      const space = toSpaceId(args["space"]);
      const accountId = toId(args["account"], "account");
      const query = windowQuery(args);
      const api = clientFor(args);

      const res = await api.analytics.get({
        path: { space, account: accountId },
        query,
      });

      const report = res.data?.data;

      if (!report) {
        throw new Error("The API returned no report.");
      }

      if (wantsJson(args)) {
        print(report, { json: true });

        return;
      }

      printReport(report);
    });
  },
});

/** Get the headers from the response. A label that exists twice gets its key added. */
function postColumnHeaders(columns: AccountPostsResource["columns"], taken: string[]): string[] {
  const used = new Set(taken);

  return columns.map((column) => {
    let header = column.label;

    if (used.has(header)) {
      header = `${column.label} (${column.key})`;
    }

    if (used.has(header)) {
      header = column.key;
    }

    used.add(header);

    return header;
  });
}

function printPosts(payload: AccountPostsResource): void {
  print({
    account: formatAccount(payload.account),
    range: formatRange(payload.range),
    collection: describeCollection(payload.collection),
    sort: `${payload.sort.key} ${payload.sort.direction}`,
    page: `${payload.meta.current_page} of ${payload.meta.last_page} (${payload.meta.per_page} per page, ${payload.meta.total} posts in range)`,
    contract: payload.contract,
  });

  const fixed = ["post_id", "published_at", "excerpt", "interactions"];
  const headers = postColumnHeaders(payload.columns, fixed);

  heading("Posts");
  print(
    payload.data.map((post) => {
      const row: Record<string, string | number> = {
        post_id: post.post_id,
        // Published dates include a time, while the ones of `range` don't.
        published_at: post.published_at ?? "-",
        excerpt: oneLine(post.excerpt, 48),
        interactions: formatValue(post.interactions.total),
      };

      payload.columns.forEach((column, index) => {
        row[headers[index] ?? column.key] = formatValue(post.metrics[column.key]?.value);
      });

      return row;
    }),
    { columns: [...fixed, ...headers] },
  );

  if (payload.columns.length === 0) {
    process.stdout.write(
      "\nThis platform has no analytics driver, so it declares no metric columns.\n",
    );
  }

  // Use the header of the table, because two columns can have the same label.
  const unavailable = payload.columns
    .map((column, index) => {
      return { column, header: headers[index] ?? column.key };
    })
    .filter(({ column }) => {
      return column.status !== "ok";
    });

  if (unavailable.length > 0) {
    process.stdout.write("\n");
    for (const { column, header } of unavailable) {
      process.stdout.write(`${header}: ${formatStatus(column.status, column.reason)}\n`);
    }
  }

  // The keys that `--sort` accepts differ per account, so list them here.
  const sortable = payload.sort.options.filter((option) => {
    return option.sortable;
  });

  const unhealthy = payload.sort.options.filter((option) => {
    return !option.sortable;
  });

  process.stdout.write(
    `\nSort keys: ${sortable
      .map((option) => {
        return option.key;
      })
      .join(", ")}\n`,
  );
  if (unhealthy.length > 0) {
    process.stdout.write(
      `Accepted but currently unmeasured: ${unhealthy
        .map((option) => {
          return option.key;
        })
        .join(", ")}\n`,
    );
  }
}

const posts = defineCommand({
  meta: {
    name: "posts",
    description: "One row per published post, with this platform's metrics",
  },
  args: {
    ...globalArgs,
    space: { type: "string", required: true, description: "The space id" },
    account: { type: "string", required: true, description: "The account id" },
    ...windowArgs,
    sort: {
      type: "string",
      description: "Order by published_at, interactions or any metric key this account declares",
    },
    dir: { type: "string", description: "asc or desc (default: desc)" },
    "per-page": {
      type: "string",
      description: `Rows per page, ${MIN_PER_PAGE}-${MAX_PER_PAGE} (default: 20)`,
    },
    page: { type: "string", description: "Page number (default: 1)" },
  },
  run: ({ args }) => {
    return guard(async () => {
      const space = toSpaceId(args["space"]);
      const accountId = toId(args["account"], "account");

      const query: {
        from?: string;
        to?: string;
        sort?: string;
        dir?: "asc" | "desc";
        per_page?: number;
        page?: number;
      } = windowQuery(args);

      if (args["sort"] !== undefined) {
        // The API validates the key, because the valid ones differ per account.
        query.sort = String(args["sort"]);
      }

      if (args["dir"] !== undefined) {
        query.dir = toDir(args["dir"]);
      }

      if (args["per-page"] !== undefined) {
        query.per_page = toPerPage(args["per-page"]);
      }

      if (args["page"] !== undefined) {
        query.page = toPage(args["page"]);
      }

      const api = clientFor(args);

      const res = await api.analytics.posts({
        path: { space, account: accountId },
        query,
      });

      // This response isn't wrapped, so `res.data.data` is only the rows.
      const payload = res.data;

      if (!payload) {
        throw new Error("The API returned no posts payload.");
      }

      if (wantsJson(args)) {
        print(payload, { json: true });

        return;
      }

      printPosts(payload);
    });
  },
});

export const analytics = defineCommand({
  meta: { name: "analytics", description: "Read analytics reports" },
  subCommands: { overview, account, posts },
});
