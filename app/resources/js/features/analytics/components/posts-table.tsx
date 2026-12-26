import { Link, router } from "@inertiajs/react";
import { Badge } from "@zilfu/design/badge";
import { Button } from "@zilfu/design/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@zilfu/design/empty";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@zilfu/design/pagination";
import { Tooltip, TooltipContent, TooltipItem, TooltipTrigger } from "@zilfu/design/tooltip";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ExternalLinkIcon,
  InfoIcon,
  LineChartIcon,
} from "lucide-react";
import { useMemo } from "react";
import { formatShortDateTime } from "@/shared/lib/dates";
import { formatMetricValue } from "@/shared/platforms/metrics";
import {
  POSTS_RELOAD_PROPS,
  postsParams,
  postsUrl,
  reasonLabel,
  servesValue,
} from "../domain/format";
import { pageWindow } from "../domain/pagination";
import type { AccountPosts, PostRow, SortDirection } from "../types";

const PUBLISHED = "published_at";

type Column = {
  key: string;
  label: string;
  /** What the metric counts, in the platform's words. */
  definition: string | null;
  sortable: boolean;
  /** Why the column can't be sorted, if so. */
  reason: string | null;
  cell: (row: PostRow) => string;
};

/** Format a figure, with a dash when it was never collected. */
function figure(value: number | null, status: PostRow["interactions"]["status"]): string {
  return servesValue(status) ? formatMetricValue(value) : "—";
}

/**
 * Get the columns: the date, then the platform's own metrics.
 *
 * The interaction score has none, because it isn't one of those.
 */
function tableColumns(posts: AccountPosts): { published: Column; metrics: Column[] } {
  const options = new Map(
    posts.sort.options.map((option) => {
      return [option.key, option];
    }),
  );

  const column = (key: string, label: string, cell: Column["cell"]): Column => {
    const option = options.get(key);

    return {
      key,
      label: option?.label ?? label,
      definition: null,
      sortable: option?.sortable ?? false,
      reason: option?.sortable === false ? option.reason : null,
      cell,
    };
  };

  return {
    published: column(PUBLISHED, "Published", (row) => {
      return row.published_at ? formatShortDateTime(row.published_at) : "—";
    }),
    metrics: posts.columns.map((metric): Column => {
      return {
        ...column(metric.key, metric.label, (row) => {
          const value = row.metrics[metric.key];

          return value ? figure(value.value, value.status) : "—";
        }),
        definition: metric.definition,
      };
    }),
  };
}

function SortIndicator({ direction }: { direction: SortDirection }) {
  return direction === "asc" ? (
    <ArrowUpIcon className="size-3" />
  ) : (
    <ArrowDownIcon className="size-3" />
  );
}

/** A header that sorts the column, or explains why it can't. */
function SortableHeader({
  column,
  active,
  direction,
  onSort,
}: {
  column: Column;
  active: boolean;
  direction: SortDirection;
  onSort: () => void;
}) {
  if (!column.sortable) {
    const note = reasonLabel(column.reason) ?? "Not reported for this account.";

    return (
      <span className="inline-flex items-center gap-1 text-muted-foreground/70">
        {column.label}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`${column.label}: ${note}`}
              className="-m-1"
            >
              <InfoIcon />
            </Button>
          </TooltipTrigger>
          <TooltipContent rich side="bottom">
            <TooltipItem term={column.label}>
              {column.definition && <span>{column.definition}</span>}
              <span>{note}</span>
            </TooltipItem>
          </TooltipContent>
        </Tooltip>
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={onSort}
      title={column.definition ?? undefined}
      /** Browsers reset `text-transform` on buttons, so set it again. */
      className={`inline-flex items-center gap-1 rounded-sm uppercase transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
        active ? "text-foreground" : ""
      }`}
    >
      {column.label}
      {active && <SortIndicator direction={direction} />}
    </button>
  );
}

function Caption({ excerpt }: { excerpt: string | null }) {
  return (
    <span className="line-clamp-1 leading-snug">
      {excerpt || <span className="text-muted-foreground">No caption</span>}
    </span>
  );
}

function NoPosts({ total }: { total: number }) {
  return (
    <Empty className="border-0">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <LineChartIcon />
        </EmptyMedia>
        <EmptyTitle>
          {total === 0 ? "No published posts in this range" : "Nothing on this page"}
        </EmptyTitle>
        <EmptyDescription>
          {total === 0
            ? "Pick a wider range or wait for new posts to be published and synced."
            : "This page is past the end of the range — step back to see the posts in it."}
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

/** Every post in the range. The server sorts and pages them. */
export function PostsTable({ posts }: { posts: AccountPosts }) {
  const { published, metrics } = useMemo(() => {
    return tableColumns(posts);
  }, [posts]);

  const { current_page, last_page, per_page, total } = posts.meta;

  const view = {
    accountId: posts.account.id,
    from: posts.range.from,
    to: posts.range.to,
  };

  const sortBy = (key: string) => {
    /** A click on the current column reverses it. Others start with the highest. */
    const direction: SortDirection =
      key === posts.sort.key && posts.sort.direction === "desc" ? "asc" : "desc";

    router.get("/analytics", postsParams({ ...view, sort: key, direction, page: 1 }), {
      only: POSTS_RELOAD_PROPS,
      preserveState: true,
      preserveScroll: true,
    });
  };

  const pageUrl = (page: number) => {
    return postsUrl({ ...view, sort: posts.sort.key, direction: posts.sort.direction, page });
  };

  const ariaSort = (key: string): "ascending" | "descending" | "none" => {
    return posts.sort.key === key
      ? posts.sort.direction === "asc"
        ? "ascending"
        : "descending"
      : "none";
  };

  const first = posts.data.length === 0 ? 0 : (current_page - 1) * per_page + 1;
  const pages = pageWindow(current_page, last_page);

  return (
    <div>
      {posts.data.length === 0 ? (
        <NoPosts total={total} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b eyebrow text-muted-foreground/80">
                <th scope="col" className="py-3.5 pr-4 pl-0 text-left font-medium">
                  Post
                </th>
                <th
                  scope="col"
                  aria-sort={ariaSort(PUBLISHED)}
                  className="px-4 py-3.5 text-left font-medium whitespace-nowrap"
                >
                  <SortableHeader
                    column={published}
                    active={posts.sort.key === PUBLISHED}
                    direction={posts.sort.direction}
                    onSort={() => {
                      return sortBy(PUBLISHED);
                    }}
                  />
                </th>
                {metrics.map((column) => {
                  return (
                    <th
                      key={column.key}
                      scope="col"
                      aria-sort={ariaSort(column.key)}
                      className="px-4 py-3.5 text-right font-medium whitespace-nowrap last:pr-0"
                    >
                      <SortableHeader
                        column={column}
                        active={posts.sort.key === column.key}
                        direction={posts.sort.direction}
                        onSort={() => {
                          return sortBy(column.key);
                        }}
                      />
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {posts.data.map((row) => {
                return (
                  <tr key={row.post_id} className="transition-colors hover:bg-muted/30">
                    <td className="min-w-[20rem] py-3.5 pr-4 pl-0">
                      <span className="flex items-center gap-2.5">
                        {row.permalink ? (
                          <a
                            href={row.permalink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-w-0 items-center gap-1.5 rounded-sm transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                          >
                            <Caption excerpt={row.excerpt} />
                            <ExternalLinkIcon
                              aria-hidden
                              className="size-3 shrink-0 text-muted-foreground"
                            />
                            <span className="sr-only">— open on the platform</span>
                          </a>
                        ) : (
                          <Caption excerpt={row.excerpt} />
                        )}
                        {row.imported && (
                          <Badge variant="secondary" className="shrink-0 text-2xs">
                            Imported
                          </Badge>
                        )}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 text-sm whitespace-nowrap text-muted-foreground">
                      {published.cell(row)}
                    </td>

                    {metrics.map((column) => {
                      return (
                        <td
                          key={column.key}
                          className="px-4 py-3.5 text-right font-mono text-sm tabular-nums last:pr-0"
                        >
                          {column.cell(row)}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {total > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t py-3.5">
          <span className="text-xs text-muted-foreground">
            {posts.data.length === 0
              ? `${total} ${total === 1 ? "post" : "posts"} in this range`
              : `Showing ${first}–${first + posts.data.length - 1} of ${total} ${
                  total === 1 ? "post" : "posts"
                }`}
          </span>

          {last_page > 1 && (
            <Pagination className="mx-0 w-auto justify-end">
              <PaginationContent>
                {current_page > 1 && (
                  <PaginationItem>
                    <PaginationPrevious asChild>
                      <Link
                        href={pageUrl(current_page - 1)}
                        only={POSTS_RELOAD_PROPS}
                        preserveScroll
                        preserveState
                      />
                    </PaginationPrevious>
                  </PaginationItem>
                )}

                {pages.map((page, index) => {
                  return page === null ? (
                    <PaginationItem key={`gap-${index}`}>
                      <PaginationEllipsis />
                    </PaginationItem>
                  ) : (
                    <PaginationItem key={page}>
                      <PaginationLink
                        asChild
                        isActive={page === current_page}
                        aria-label={`Go to page ${page}`}
                      >
                        <Link
                          href={pageUrl(page)}
                          only={POSTS_RELOAD_PROPS}
                          preserveScroll
                          preserveState
                        >
                          {page}
                        </Link>
                      </PaginationLink>
                    </PaginationItem>
                  );
                })}

                {current_page < last_page && (
                  <PaginationItem>
                    <PaginationNext asChild>
                      <Link
                        href={pageUrl(current_page + 1)}
                        only={POSTS_RELOAD_PROPS}
                        preserveScroll
                        preserveState
                      />
                    </PaginationNext>
                  </PaginationItem>
                )}
              </PaginationContent>
            </Pagination>
          )}
        </div>
      )}
    </div>
  );
}
