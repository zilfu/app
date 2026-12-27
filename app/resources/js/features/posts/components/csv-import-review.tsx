import { Button } from "@zilfu/design/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@zilfu/design/empty";
import { CircleCheckIcon, Loader2Icon, UsersIcon } from "lucide-react";
import { DateTime } from "luxon";
import { type ReactNode, useMemo, useState } from "react";
import { EDGE_TO_EDGE } from "@/components/data-table";
import { cn } from "@/shared/lib/utils";
import type { Account, Space } from "@/shared/types";
import { type AccountMatches, listSources, matchAccounts } from "../domain/csv-accounts";
import { assignRole, columnOf } from "../domain/csv-columns";
import { type DateOrder, detectDateOrder, localeDateOrder } from "../domain/csv-dates";
import { buildRows, type RowNote } from "../domain/csv-rows";
import type { CsvFile } from "../hooks/use-csv-file";
import { usePinterestBoards } from "../hooks/use-pinterest-boards";
import { useCheckCsvRows } from "../use-cases/use-check-csv-rows";
import { useStartCsvImport } from "../use-cases/use-start-csv-import";
import { CsvImportAccounts } from "./csv-import-accounts";
import { CsvImportColumns } from "./csv-import-columns";
import { CsvImportDates } from "./csv-import-dates";
import { CsvImportHeader } from "./csv-import-header";
import { CsvImportMode } from "./csv-import-mode";
import { CsvNotesTable, CsvPostsTable } from "./csv-import-tables";
import { CsvImportTabs, type CsvTab } from "./csv-import-tabs";

/** The words after the tab's count, in the title. */
const HEADLINE: Record<CsvTab, [one: string, many: string]> = {
  ready: ["post to import", "posts to import"],
  problems: ["row to fix", "rows to fix"],
  skipped: ["row left out", "rows left out"],
};

/** A workspace starts in UTC, so that says nothing about where its people are. */
function defaultZone({ timezone }: Space): string {
  return timezone && timezone !== "UTC" ? timezone : DateTime.local().zoneName;
}

function count(amount: number, noun: string): string {
  return `${amount.toLocaleString()} ${amount === 1 ? noun : `${noun}s`}`;
}

function byLine(a: RowNote, b: RowNote): number {
  return a.line - b.line;
}

function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold">{title}</h2>
      {children}
    </section>
  );
}

/** Matches an open file to the workspace, next to the posts that come out of it. */
export function CsvImportReview({
  space,
  accounts,
  file,
  maxRows,
  canPublish,
  onCancel,
}: {
  space: Space;
  accounts: Account[];
  file: CsvFile;
  maxRows: number;
  canPublish: boolean;
  onCancel: () => void;
}) {
  const { table } = file;
  const [tab, setTab] = useState<CsvTab>("ready");
  const [columns, setColumns] = useState(table.columns);
  const [zone, setZone] = useState(defaultZone(space));
  const [chosenOrder, setChosenOrder] = useState<DateOrder | null>(null);
  const [chosenMatches, setChosenMatches] = useState<AccountMatches>({});
  const [asDrafts, setAsDrafts] = useState(false);
  // Fixed, because every change of the rows checks them again.
  const [now] = useState(Date.now);

  // The composer hides paused accounts too.
  const active = useMemo(() => {
    return accounts.filter((account) => {
      return account.is_active;
    });
  }, [accounts]);

  const sources = useMemo(() => {
    return listSources(table, columns);
  }, [table, columns]);

  const matches = useMemo(() => {
    return { ...matchAccounts(sources, active), ...chosenMatches };
  }, [sources, active, chosenMatches]);

  const used = useMemo(() => {
    const ids = new Set(
      sources.flatMap((source) => {
        return matches[source.key] ?? [];
      }),
    );

    return active.filter((account) => {
      return ids.has(String(account.id));
    });
  }, [sources, matches, active]);

  const boards = usePinterestBoards(space.id, used);

  const detectedOrder = useMemo(() => {
    const date = columnOf(columns, "date");

    return detectDateOrder(
      table.records.map(({ cells }) => {
        return cells[date] ?? "";
      }),
    );
  }, [table, columns]);

  const order =
    chosenOrder ??
    (detectedOrder === "none" || detectedOrder === null
      ? localeDateOrder(navigator.language)
      : detectedOrder);

  const built = useMemo(() => {
    return buildRows({
      table,
      columns,
      order,
      zone,
      accounts: active,
      matches,
      boards: boards.chosen,
      asDrafts,
      now,
    });
  }, [table, columns, order, zone, active, matches, boards.chosen, asDrafts, now]);

  const candidates = useMemo(() => {
    return built.ready.slice(0, maxRows);
  }, [built, maxRows]);

  const check = useCheckCsvRows(space.id, candidates);
  const { start, processing, error } = useStartCsvImport(space.id);

  const { ready, problems, skipped } = useMemo(() => {
    const refused = candidates.flatMap((row) => {
      const problem = check.problems.get(row.line);

      return problem ? [{ ...problem, text: row.text }] : [];
    });

    return {
      ready: candidates.filter((row) => {
        return !check.problems.has(row.line);
      }),
      problems: [
        ...built.problems,
        ...refused.filter((problem) => {
          return !problem.duplicate;
        }),
      ].toSorted(byLine),
      skipped: [
        ...built.skipped,
        ...refused.filter((problem) => {
          return problem.duplicate;
        }),
      ].toSorted(byLine),
    };
  }, [built, candidates, check.problems]);

  const counts = { ready: ready.length, problems: problems.length, skipped: skipped.length };

  const drafts = ready.filter((row) => {
    return row.isDraft;
  }).length;

  const allDrafts = asDrafts || (drafts > 0 && drafts === ready.length);
  const isBusy = check.checking || processing;

  const label = allDrafts
    ? `Save ${count(ready.length, "draft")}`
    : canPublish
      ? `Import ${count(ready.length, "post")}`
      : `Send ${count(ready.length, "post")} for approval`;

  return (
    <>
      <CsvImportHeader
        title={
          <>
            <span className="tabular-nums">{counts[tab].toLocaleString()}</span>{" "}
            <span className="text-muted-foreground">
              {HEADLINE[tab][counts[tab] === 1 ? 0 : 1]}
            </span>
          </>
        }
      >
        <CsvImportTabs value={tab} counts={counts} onChange={setTab} />
        <div className="flex min-w-0 flex-wrap items-center gap-2 sm:ml-auto">
          <span
            className="max-w-56 truncate text-sm text-muted-foreground max-sm:hidden"
            title={file.name}
          >
            {file.name}
          </span>
          <Button variant="outline" onClick={onCancel}>
            Change file
          </Button>
          <Button
            disabled={ready.length === 0 || check.failed || isBusy}
            onClick={() => {
              return start(
                file.name,
                ready.map((row) => {
                  return row.payload;
                }),
              );
            }}
          >
            {isBusy && <Loader2Icon className="size-3.5 animate-spin" />}
            {check.checking ? "Checking the posts…" : label}
          </Button>
        </div>
        {(error || check.failed) && (
          <p role="alert" className="w-full text-sm text-destructive">
            {error ?? (
              <>
                The posts could not be checked.{" "}
                <button
                  type="button"
                  className="cursor-pointer font-medium underline"
                  onClick={check.retry}
                >
                  Try again
                </button>
              </>
            )}
          </p>
        )}
      </CsvImportHeader>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto border-t lg:flex-row lg:overflow-hidden">
        <div
          className={cn(
            EDGE_TO_EDGE,
            "flex min-w-0 flex-col pb-6 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain",
          )}
        >
          {counts[tab] === 0 ? (
            <Empty className="mt-6 border bg-muted/50">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  {tab === "ready" ? <UsersIcon /> : <CircleCheckIcon />}
                </EmptyMedia>
                <EmptyTitle>
                  {tab === "ready"
                    ? "No posts to import yet"
                    : tab === "problems"
                      ? "Nothing to fix"
                      : "Nothing left out"}
                </EmptyTitle>
                <EmptyDescription>
                  {tab === "ready"
                    ? built.unmatched > 0
                      ? "Choose the accounts, and the posts appear here."
                      : "The other tabs show why."
                    : tab === "problems"
                      ? "Rows with a mistake would show up here."
                      : "Every row of your file becomes a post."}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : tab === "ready" ? (
            <CsvPostsTable posts={ready} zone={zone} />
          ) : (
            <>
              <CsvNotesTable key={tab} notes={tab === "problems" ? problems : skipped} />
              {tab === "problems" && (
                <p className="px-6 pt-4 text-sm text-muted-foreground">
                  Fix these in your file and import it again. The posts that are already in Zilfu
                  are left out.
                </p>
              )}
            </>
          )}
        </div>

        <aside
          aria-label="Import settings"
          // First on small screens, because the posts depend on it.
          // The other tabs would open below them.
          className={cn(
            "flex shrink-0 flex-col gap-7 border-b p-6 max-lg:order-first lg:w-[23.5rem] lg:overflow-y-auto lg:overscroll-contain lg:border-b-0 lg:border-l lg:bg-muted/10",
            tab !== "ready" && "max-lg:hidden",
          )}
        >
          <SettingsSection title="Accounts">
            <CsvImportAccounts
              sources={sources}
              accounts={active}
              matches={matches}
              unmatched={built.unmatched}
              onChange={(key, ids) => {
                return setChosenMatches((current) => {
                  return { ...current, [key]: ids };
                });
              }}
              boards={boards.boards}
              chosenBoards={boards.chosen}
              onBoardChange={boards.choose}
            />
          </SettingsSection>

          {columnOf(columns, "date") !== -1 && (
            <SettingsSection title="Dates">
              <CsvImportDates
                zone={zone}
                onZoneChange={setZone}
                order={order}
                onOrderChange={setChosenOrder}
                asksOrder={detectedOrder !== "none"}
                isOrderUnclear={detectedOrder === null}
              />
            </SettingsSection>
          )}

          <CsvImportColumns
            columns={columns}
            detected={table.columns}
            onChange={(index, role) => {
              return setColumns((current) => {
                return assignRole(current, index, role);
              });
            }}
          />

          <SettingsSection title="After the import">
            <CsvImportMode asDrafts={asDrafts} canPublish={canPublish} onChange={setAsDrafts} />
            {!allDrafts && drafts > 0 && (
              <p className="text-sm text-muted-foreground">
                {drafts === 1
                  ? "1 post is a draft or has no date in your file, so it is saved as a draft."
                  : `${drafts} posts are drafts or have no date in your file, so they are saved as drafts.`}
              </p>
            )}
            {built.ready.length > maxRows && (
              <p className="text-sm text-muted-foreground">
                Only the first {maxRows.toLocaleString()} posts are imported at a time. Import the
                same file again afterwards for the others.
              </p>
            )}
          </SettingsSection>
        </aside>
      </div>
    </>
  );
}
