import { Badge } from "@zilfu/design/badge";
import { Button } from "@zilfu/design/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@zilfu/design/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@zilfu/design/table";
import { ImageIcon } from "lucide-react";
import { DateTime } from "luxon";
import { useState } from "react";
import type { ReadyRow, RowProblem } from "../domain/csv-rows";
import { ComposerAccountAvatar } from "./composer-accounts";

/** The rows shown before the user asks for all of them. */
const FIRST_ROWS = 10;

function ShowAll({ total, onClick }: { total: number; onClick: () => void }) {
  return (
    <Button variant="ghost" size="sm" className="self-start" onClick={onClick}>
      Show all {total}
    </Button>
  );
}

/** The rows that can't be imported, with the reason. */
export function CsvProblemsCard({ problems }: { problems: RowProblem[] }) {
  const [all, setAll] = useState(false);

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {problems.length === 1 ? "1 row needs a fix" : `${problems.length} rows need a fix`}
        </CardTitle>
        <CardDescription>
          They are left out. Fix them in your file and open it again, or import the others now and
          these later. Zilfu never imports the same post twice.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <ul className="flex flex-col divide-y">
          {(all ? problems : problems.slice(0, FIRST_ROWS)).map((problem) => {
            return (
              <li key={problem.line} className="flex gap-3 py-2.5 first:pt-0 last:pb-0">
                <span className="w-14 shrink-0 text-muted-foreground tabular-nums">
                  Row {problem.line}
                </span>
                <div className="min-w-0">
                  <p>{problem.message}</p>
                  {problem.text && <p className="truncate text-muted-foreground">{problem.text}</p>}
                </div>
              </li>
            );
          })}
        </ul>
        {!all && problems.length > FIRST_ROWS && (
          <ShowAll
            total={problems.length}
            onClick={() => {
              return setAll(true);
            }}
          />
        )}
      </CardContent>
    </Card>
  );
}

/** The posts that will be created, in the timezone of the file. */
export function CsvReviewCard({
  rows,
  zone,
  past,
  duplicates,
  asDrafts,
}: {
  rows: ReadyRow[];
  zone: string;
  past: number;
  /** The posts that are in Zilfu already. */
  duplicates: number;
  asDrafts: boolean;
}) {
  const [all, setAll] = useState(false);
  const local = DateTime.local();

  const differs = rows.some((row) => {
    return (
      row.at !== null &&
      DateTime.fromMillis(row.at, { zone }).offset !== DateTime.fromMillis(row.at).offset
    );
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>{rows.length === 1 ? "1 post" : `${rows.length} posts`} to import</CardTitle>
        <CardDescription>
          {past > 0 &&
            `${past === 1 ? "1 row is" : `${past} rows are`} left out, because the time has passed or the post is already published. `}
          {duplicates > 0 &&
            `${duplicates === 1 ? "1 post is" : `${duplicates} posts are`} already in Zilfu, and won't be imported again. `}
          {differs &&
            `The times below are in ${zone}. The Zilfu calendar shows them in ${local.zoneName}.`}
        </CardDescription>
      </CardHeader>
      {rows.length > 0 && (
        <CardContent className="flex flex-col gap-3">
          <div className="-mx-4 border-y">
            <Table className="min-w-[36rem] table-fixed">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-48">Date</TableHead>
                  <TableHead>Text</TableHead>
                  <TableHead className="w-16">Media</TableHead>
                  <TableHead className="w-36">Accounts</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(all ? rows : rows.slice(0, FIRST_ROWS)).map((row) => {
                  return (
                    <TableRow key={row.line}>
                      <TableCell>
                        <span className="flex items-center gap-2">
                          <span className="truncate tabular-nums">
                            {row.at === null
                              ? "No date"
                              : DateTime.fromMillis(row.at, { zone }).toLocaleString({
                                  weekday: "short",
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                  hour: "numeric",
                                  minute: "2-digit",
                                })}
                          </span>
                          {row.isDraft && !asDrafts && <Badge variant="secondary">Draft</Badge>}
                        </span>
                      </TableCell>
                      <TableCell className="truncate" title={row.text}>
                        {row.text || <span className="text-muted-foreground">No text</span>}
                      </TableCell>
                      <TableCell>
                        {row.mediaCount > 0 && (
                          <span className="flex items-center gap-1 text-muted-foreground tabular-nums">
                            <ImageIcon className="size-3.5" aria-label="Files" />
                            {row.mediaCount}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <span className="flex items-center gap-1.5">
                          {row.accounts.slice(0, 4).map((account) => {
                            return (
                              <span key={account.id} title={account.display_name}>
                                <ComposerAccountAvatar account={account} size="xs" />
                              </span>
                            );
                          })}
                          {row.accounts.length > 4 && (
                            <span className="text-xs text-muted-foreground">
                              +{row.accounts.length - 4}
                            </span>
                          )}
                        </span>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          {!all && rows.length > FIRST_ROWS && (
            <ShowAll
              total={rows.length}
              onClick={() => {
                return setAll(true);
              }}
            />
          )}
        </CardContent>
      )}
    </Card>
  );
}
