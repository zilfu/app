import { Deferred, Link } from "@inertiajs/react";
import { Button } from "@zilfu/design/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@zilfu/design/empty";
import { DownloadIcon, LineChartIcon } from "lucide-react";
import { PAGE_SHELL_FLUSH_SCROLLER, PageShell } from "@/components/page-shell";
import {
  AccountPicker,
  AudienceStats,
  CollectionBanner,
  DateRangePicker,
  exportUrl,
  KpiRow,
  PostsTable,
  PostsTableSkeleton,
  ReportSkeleton,
  ShareReportSheet,
} from "@/features/analytics";
import type { AccountPosts, AccountReport, SharedReport } from "@/features/analytics";
import { AppLayout } from "@/layouts/app-layout";
import { formatShortDateTime } from "@/shared/lib/dates";
import type { Account } from "@/shared/types";

interface Props {
  accounts?: { data: Account[] };
  account_id: number | null;
  from: string;
  to: string;
  timezone: string;
  report?: AccountReport | null;
  posts?: AccountPosts | null;
  space_name: string;
  can_share: boolean;
  shared_reports?: SharedReport[];
}

/** Get the text that says when the numbers were last updated. */
function syncedNote(report: AccountReport | null | undefined): string | undefined {
  if (!report) {
    return undefined;
  }

  const { collection } = report;

  return collection.last_collected_at
    ? `Synced ${formatShortDateTime(collection.last_collected_at)} - Sync is every ${collection.cadence_hours}h`
    : "Not synced yet";
}

/** A section of the report. */
function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-medium">{title}</h2>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  );
}

function Report({ report }: { report: AccountReport }) {
  const cohortNote = report.series?.note ?? report.basis?.note;

  return (
    <div className="flex flex-col gap-10">
      <CollectionBanner collection={report.collection} />

      <Section
        title="Performance"
        description={cohortNote ?? "How the posts published in this range have performed."}
      >
        <KpiRow report={report} />
      </Section>

      <Section
        title="Audience"
        description="Daily snapshots of this account’s standing figures over the selected range."
      >
        <AudienceStats report={report} />
      </Section>
    </div>
  );
}

function NoAccounts() {
  return (
    <Empty className="flex-1 border bg-muted/50">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <LineChartIcon />
        </EmptyMedia>
        <EmptyTitle>No accounts to report on</EmptyTitle>
        <EmptyDescription>
          Connect a social account and its analytics start collecting within a few hours of the
          first published post.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button asChild>
          <Link href="/settings/accounts">Connect an account</Link>
        </Button>
      </EmptyContent>
    </Empty>
  );
}

function Analytics({
  accounts,
  account_id,
  from,
  to,
  timezone,
  report,
  posts,
  space_name,
  can_share,
  shared_reports,
}: Props) {
  const options = accounts?.data ?? [];
  const hasAccount = account_id !== null;

  const accountName = options.find((account) => {
    return account.id === account_id;
  })?.display_name;

  return (
    <PageShell variant="card">
      <header className="flex shrink-0 flex-col gap-4 px-6 pt-5 pb-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="hidden text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase md:block">
            Analytics
          </h1>
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
            <p className="truncate text-2xl font-semibold tracking-tight">
              {hasAccount ? (accountName ?? "\u00A0") : "Nothing to report yet"}
            </p>
            {/** The space keeps the line's height while the report loads. */}
            {hasAccount && (
              <span className="text-sm text-muted-foreground">
                {syncedNote(report) ?? "\u00A0"}
              </span>
            )}
          </div>
        </div>
        {hasAccount && (
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <AccountPicker accounts={options} accountId={account_id} from={from} to={to} />
              <DateRangePicker from={from} to={to} accountId={account_id} timezone={timezone} />
            </div>
            <div className="flex shrink-0 items-center gap-2 sm:ml-auto">
              {can_share && (
                <ShareReportSheet
                  reports={shared_reports ?? []}
                  accounts={options}
                  accountId={account_id}
                  from={from}
                  to={to}
                  spaceName={space_name}
                />
              )}
              <Button variant="outline" asChild>
                <a href={exportUrl(from, to, account_id)}>
                  <DownloadIcon className="size-3.5" />
                  Export CSV
                </a>
              </Button>
            </div>
          </div>
        )}
      </header>

      <div className={`${PAGE_SHELL_FLUSH_SCROLLER} flex flex-col px-6`}>
        <div className="flex w-full min-w-0 flex-1 flex-col gap-8 pt-2 pb-6">
          {!hasAccount ? (
            <NoAccounts />
          ) : (
            <>
              <Deferred data="report" fallback={<ReportSkeleton />}>
                {report ? <Report report={report} /> : <ReportSkeleton />}
              </Deferred>

              {/** Reloads on its own, so sorting the posts doesn't reload the report. */}
              <Section
                title="Posts"
                description="Every post published in the selected range. Sort by any metric this account reports to find the ones that earned it."
              >
                <Deferred data="posts" fallback={<PostsTableSkeleton />}>
                  {posts ? <PostsTable posts={posts} /> : <PostsTableSkeleton />}
                </Deferred>
              </Section>
            </>
          )}
        </div>
      </div>
    </PageShell>
  );
}

Analytics.layout = (page: React.ReactNode) => {
  return <AppLayout title="Analytics">{page}</AppLayout>;
};

export default Analytics;
