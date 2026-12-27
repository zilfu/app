import { Alert, AlertDescription } from "@zilfu/design/alert";
import { Button } from "@zilfu/design/button";
import { Card, CardContent, CardHeader, CardTitle } from "@zilfu/design/card";
import { Field, FieldContent, FieldDescription, FieldLabel, FieldTitle } from "@zilfu/design/field";
import { RadioGroup, RadioGroupItem } from "@zilfu/design/radio-group";
import { InfoIcon, Loader2Icon } from "lucide-react";
import { DateTime } from "luxon";
import { useMemo, useState } from "react";
import type { Account, Space } from "@/shared/types";
import { type AccountMatches, listSources, matchAccounts } from "../domain/csv-accounts";
import { assignRole, columnOf } from "../domain/csv-columns";
import { type DateOrder, detectDateOrder, localeDateOrder } from "../domain/csv-dates";
import { buildRows } from "../domain/csv-rows";
import type { CsvFile } from "../hooks/use-csv-file";
import { usePinterestBoards } from "../hooks/use-pinterest-boards";
import { useCheckCsvRows } from "../use-cases/use-check-csv-rows";
import { useStartCsvImport } from "../use-cases/use-start-csv-import";
import { CsvAccountsCard } from "./csv-accounts-card";
import { CsvColumnsCard } from "./csv-columns-card";
import { CsvDatesCard } from "./csv-dates-card";
import { CsvProblemsCard, CsvReviewCard } from "./csv-review-card";

/** A workspace starts in UTC, so that says nothing about where its people are. */
function defaultZone({ timezone }: Space): string {
  return timezone && timezone !== "UTC" ? timezone : DateTime.local().zoneName;
}

function posts(count: number, noun = "post"): string {
  return `${count} ${count === 1 ? noun : `${noun}s`}`;
}

/** Matches an open file to the workspace, and starts the import. */
export function CsvImportForm({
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

  const { importable, problems } = useMemo(() => {
    return {
      importable: candidates.filter((row) => {
        return !check.problems.has(row.line);
      }),
      problems: [
        ...built.problems,
        ...candidates.flatMap((row) => {
          const problem = check.problems.get(row.line);

          return problem && !problem.duplicate
            ? [{ line: row.line, text: row.text, message: problem.message }]
            : [];
        }),
      ].toSorted((a, b) => {
        return a.line - b.line;
      }),
    };
  }, [built, candidates, check.problems]);

  const duplicates = [...check.problems.values()].filter((problem) => {
    return problem.duplicate;
  }).length;

  const drafts = importable.filter((row) => {
    return row.isDraft;
  }).length;

  const allDrafts = asDrafts || (drafts > 0 && drafts === importable.length);

  const label = allDrafts
    ? `Save ${posts(importable.length, "draft")}`
    : canPublish
      ? `Import ${posts(importable.length)}`
      : `Send ${posts(importable.length)} for approval`;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="min-w-0 truncate text-sm">
          <span className="font-medium">{file.name}</span>{" "}
          <span className="text-muted-foreground">
            {table.records.length === 1 ? "1 row" : `${table.records.length} rows`}
          </span>
        </p>
        <Button variant="outline" size="sm" onClick={onCancel}>
          Choose another file
        </Button>
      </div>

      <CsvColumnsCard
        columns={columns}
        detected={table.columns}
        onChange={(index, role) => {
          return setColumns((current) => {
            return assignRole(current, index, role);
          });
        }}
      />

      {columnOf(columns, "date") !== -1 && (
        <CsvDatesCard
          zone={zone}
          onZoneChange={setZone}
          order={order}
          onOrderChange={setChosenOrder}
          asksOrder={detectedOrder !== "none"}
          isOrderUnclear={detectedOrder === null}
        />
      )}

      <CsvAccountsCard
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

      {problems.length > 0 && <CsvProblemsCard problems={problems} />}

      <CsvReviewCard
        rows={importable}
        zone={zone}
        past={built.past}
        duplicates={duplicates}
        asDrafts={asDrafts}
      />

      <Card>
        <CardHeader>
          <CardTitle>Import</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <RadioGroup
            value={asDrafts ? "drafts" : "schedule"}
            onValueChange={(value) => {
              return setAsDrafts(value === "drafts");
            }}
            aria-label="What to do with the posts"
          >
            <FieldLabel htmlFor="csv-schedule">
              <Field orientation="horizontal">
                <RadioGroupItem value="schedule" id="csv-schedule" />
                <FieldContent>
                  <FieldTitle>
                    {canPublish ? "Schedule the posts" : "Send the posts for approval"}
                  </FieldTitle>
                  <FieldDescription>
                    {canPublish
                      ? "They go out at their time. Delete them in your old tool first, or they are published twice."
                      : "They go out at their time once someone approves them."}
                  </FieldDescription>
                </FieldContent>
              </Field>
            </FieldLabel>
            <FieldLabel htmlFor="csv-drafts">
              <Field orientation="horizontal">
                <RadioGroupItem value="drafts" id="csv-drafts" />
                <FieldContent>
                  <FieldTitle>Save everything as drafts</FieldTitle>
                  <FieldDescription>
                    Nothing goes out. The calendar shows the drafts at their planned time, and you
                    schedule each one yourself.
                  </FieldDescription>
                </FieldContent>
              </Field>
            </FieldLabel>
          </RadioGroup>

          {!allDrafts && drafts > 0 && (
            <Alert>
              <InfoIcon />
              <AlertDescription>
                {drafts === 1
                  ? "1 post is a draft or has no date in your file, and will be saved as a draft."
                  : `${drafts} posts are drafts or have no date in your file, and will be saved as drafts.`}
              </AlertDescription>
            </Alert>
          )}

          {built.ready.length > maxRows && (
            <Alert>
              <InfoIcon />
              <AlertDescription>
                Only the first {maxRows.toLocaleString()} posts are imported at a time. Import the
                same file again afterwards for the others.
              </AlertDescription>
            </Alert>
          )}

          {check.failed && (
            <p role="alert" className="text-sm text-destructive">
              The posts could not be checked.{" "}
              <button
                type="button"
                className="cursor-pointer font-medium underline"
                onClick={check.retry}
              >
                Try again
              </button>
            </p>
          )}

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <Button
            size="lg"
            className="self-start"
            disabled={importable.length === 0 || check.checking || check.failed || processing}
            onClick={() => {
              return start(
                file.name,
                importable.map((row) => {
                  return row.payload;
                }),
              );
            }}
          >
            {(check.checking || processing) && <Loader2Icon className="size-3.5 animate-spin" />}
            {check.checking ? "Checking the posts…" : label}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
