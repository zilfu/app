import { Link, router, usePage } from "@inertiajs/react";
import { Button } from "@zilfu/design/button";
import { DateRangePicker } from "@zilfu/design/date-range-picker";
import { MultiSelectFilter } from "@/components/multi-select-filter";
import { PAGE_SHELL_FLUSH_SCROLLER, PageShell } from "@/components/page-shell";
import {
  postSource,
  PostSourcesCard,
  PublishedPostsChart,
  SocialPostKpis,
  TopPosters,
} from "@/features/backoffice";
import type { PostActivityProps } from "@/features/backoffice";
import { BackofficeLayout } from "@/layouts/backoffice-layout";

const URL = "/backoffice/posts";

function Posts({
  posts_by_social,
  posts_by_source,
  posters,
  published_per_day,
  published_posts,
  filters,
  status_options,
  source_options,
}: PostActivityProps) {
  const filtered = usePage().url.includes("?");
  const total = published_posts.meta.total;
  const everyStatus = filters.statuses.length === status_options.length;

  /** Every status is the default, so "all" isn't sent. */
  function visit(changes: Partial<Pick<typeof filters, "from" | "to" | "statuses" | "sources">>) {
    const next = { ...filters, ...changes };
    const all = next.statuses.length === 0 || next.statuses.length === status_options.length;

    router.get(
      URL,
      {
        from: next.from,
        to: next.to,
        ...(all ? {} : { statuses: next.statuses }),
        ...(next.sources.length === 0 ? {} : { sources: next.sources }),
      },
      { preserveScroll: true, preserveState: true },
    );
  }

  return (
    <PageShell variant="card">
      <header className="flex shrink-0 flex-col gap-4 px-6 pt-5 pb-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="hidden text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase md:block">
            Posts
          </h1>
          <p className="text-2xl font-semibold tracking-tight">
            <span className="tabular-nums">{total.toLocaleString()}</span>{" "}
            <span className="text-muted-foreground">{total === 1 ? "post" : "posts"} by</span>{" "}
            <span className="tabular-nums">{posters.total.toLocaleString()}</span>{" "}
            <span className="text-muted-foreground">{posters.total === 1 ? "user" : "users"}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DateRangePicker
            from={filters.from}
            to={filters.to}
            timezone="UTC"
            includeFuturePresets
            onChange={(range) => {
              return visit(range);
            }}
          />
          <MultiSelectFilter
            options={status_options.map((status) => {
              return { value: String(status.value), label: status.label };
            })}
            selected={everyStatus ? [] : filters.statuses.map(String)}
            onChange={(next) => {
              return visit({ statuses: next.map(Number) });
            }}
            allLabel="All statuses"
            noun="statuses"
          />
          <MultiSelectFilter
            options={source_options.map((source) => {
              return { value: source, label: postSource(source).label };
            })}
            selected={filters.sources}
            onChange={(next) => {
              return visit({ sources: next });
            }}
            allLabel="Created with anything"
            noun="sources"
          />
          {filtered && (
            <Button variant="ghost" className="font-normal sm:ml-auto" asChild>
              <Link href={URL}>Reset</Link>
            </Button>
          )}
        </div>
      </header>

      <div className={`${PAGE_SHELL_FLUSH_SCROLLER} flex flex-col px-6`}>
        <div className="flex w-full min-w-0 flex-1 flex-col gap-4 pt-2 pb-6">
          <PostSourcesCard sources={posts_by_source} />
          <SocialPostKpis stats={posts_by_social} statuses={filters.statuses} />
          <PublishedPostsChart days={published_per_day} statuses={filters.statuses} />
          <SectionHeading className="pt-4">Users</SectionHeading>
          <TopPosters posters={posters} />
          <p className="text-xs text-muted-foreground">
            Days are UTC. Published posts count on their publish date, the rest on their scheduled
            date, or creation date when unscheduled. Thread replies and imported posts are excluded.
            Users count the people who wrote the posts.
          </p>
        </div>
      </div>
    </PageShell>
  );
}

function SectionHeading({ children, className }: { children: string; className?: string }) {
  return (
    <h2
      className={`text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase ${className ?? ""}`}
    >
      {children}
    </h2>
  );
}

Posts.layout = (page: React.ReactNode) => {
  return <BackofficeLayout title="Posts">{page}</BackofficeLayout>;
};

export default Posts;
