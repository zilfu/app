import { router } from "@inertiajs/react";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@zilfu/design/empty";
import {
  DownloadIcon,
  HandshakeIcon,
  LayersIcon,
  MessageCircleWarningIcon,
  ShieldAlertIcon,
  WebhookIcon,
} from "lucide-react";
import { EDGE_TO_EDGE, TablePagination } from "@/components/data-table";
import { PAGE_SHELL_FLUSH_SCROLLER, PageShell } from "@/components/page-shell";
import { SingleSelectFilter } from "@/components/single-select-filter";
import { TabRail, WebhookEventsTable, WebhookPlatformCard } from "@/features/backoffice";
import type {
  BackofficeWebhookEvent,
  BackofficeWebhookEventKind,
  BackofficeWebhookFilters,
  BackofficeWebhookPlatform,
} from "@/features/backoffice";
import { BackofficeLayout } from "@/layouts/backoffice-layout";
import { cn } from "@/shared/lib/utils";
import { platformNetworkName } from "@/shared/platforms/registry";
import type { Paginated } from "@/shared/types";

type KindTab = "all" | BackofficeWebhookEventKind;

interface Props {
  platforms: BackofficeWebhookPlatform[];
  events: Paginated<BackofficeWebhookEvent>;
  counts: Record<KindTab, number>;
  filters: BackofficeWebhookFilters;
}

const KIND_TABS = [
  { value: "all", label: "All", icon: LayersIcon },
  { value: "received", label: "Received", icon: DownloadIcon },
  { value: "sync_caught", label: "Missed", icon: MessageCircleWarningIcon },
  { value: "invalid_signature", label: "Bad signatures", icon: ShieldAlertIcon },
  { value: "verification", label: "Handshakes", icon: HandshakeIcon },
] as const;

function Webhooks({ platforms, events, counts, filters }: Props) {
  const filtered = filters.platform !== "" || filters.kind !== "";

  const healthy = platforms.filter((platform) => {
    return platform.status === "ok";
  }).length;

  /** Every change but the page number goes back to page 1. */
  function visit(changes: Partial<BackofficeWebhookFilters & { page: number }>) {
    const next = { ...filters, page: 1, ...changes };

    router.get(
      "/backoffice/webhooks",
      {
        ...(next.platform ? { platform: next.platform } : {}),
        ...(next.kind ? { kind: next.kind } : {}),
        ...(next.page > 1 ? { page: next.page } : {}),
      },
      { preserveScroll: true, preserveState: true },
    );
  }

  return (
    <PageShell variant="card">
      <header className="flex shrink-0 flex-col gap-4 px-6 pt-5 pb-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="hidden text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase md:block">
            Webhooks
          </h1>
          <p className="text-2xl font-semibold tracking-tight">
            <span className="tabular-nums">{healthy}</span>{" "}
            <span className="text-muted-foreground">of</span>{" "}
            <span className="tabular-nums">{platforms.length}</span>{" "}
            <span className="text-muted-foreground">platforms healthy</span>
          </p>
        </div>
      </header>

      <div className={cn(PAGE_SHELL_FLUSH_SCROLLER, EDGE_TO_EDGE, "flex flex-col pb-6")}>
        <section
          aria-label="Platforms"
          className="grid shrink-0 gap-3 px-6 pt-2 sm:grid-cols-2 lg:grid-cols-3"
        >
          {platforms.map((platform) => {
            return <WebhookPlatformCard key={platform.platform} platform={platform} />;
          })}
        </section>

        <div className="flex shrink-0 flex-wrap items-center gap-3 px-6 pt-6 pb-4">
          <TabRail<KindTab>
            label="Kind of event"
            value={filters.kind || "all"}
            onChange={(kind) => {
              return visit({ kind: kind === "all" ? "" : kind });
            }}
            items={KIND_TABS.map((tab) => {
              return {
                value: tab.value,
                label: tab.label,
                icon: tab.icon,
                count: counts[tab.value],
              };
            })}
          />
          <SingleSelectFilter
            options={[
              { value: "all", label: "Any platform" },
              ...platforms.map(({ platform }) => {
                return { value: platform, label: platformNetworkName(platform) };
              }),
            ]}
            value={filters.platform || "all"}
            onChange={(platform) => {
              return visit({ platform: platform === "all" ? "" : platform });
            }}
            icon={WebhookIcon}
            label="Filter by platform"
            className="sm:ml-auto"
          />
        </div>

        {events.data.length === 0 ? (
          <Empty className="border bg-muted/50">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <WebhookIcon />
              </EmptyMedia>
              <EmptyTitle>{filtered ? "No events match" : "No events yet"}</EmptyTitle>
              <EmptyDescription>
                {filtered
                  ? "Try another tab or platform."
                  : "They show up here as soon as a platform sends one."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className="min-w-0">
            <WebhookEventsTable events={events.data} />

            <TablePagination
              page={events.meta.current_page}
              lastPage={events.meta.last_page}
              onPage={(page) => {
                return visit({ page });
              }}
            />
          </div>
        )}
      </div>
    </PageShell>
  );
}

Webhooks.layout = (page: React.ReactNode) => {
  return <BackofficeLayout title="Webhooks">{page}</BackofficeLayout>;
};

export default Webhooks;
