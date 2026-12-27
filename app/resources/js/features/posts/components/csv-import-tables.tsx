import { Badge } from "@zilfu/design/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@zilfu/design/table";
import { ImageIcon } from "lucide-react";
import { DateTime } from "luxon";
import { useState } from "react";
import { AccountAvatar } from "@/components/account-avatar";
import {
  DATA_TABLE_CLASS,
  DATA_TABLE_HEADER_CLASS,
  TablePagination,
} from "@/components/data-table";
import { cn } from "@/shared/lib/utils";
import type { ReadyRow, RowNote } from "../domain/csv-rows";

const PER_PAGE = 50;

/** The accounts that fit in a cell. */
const MAX_AVATARS = 3;

/** One page of the rows, which can be fewer after a change of the settings. */
function usePage<T>(rows: T[]) {
  const [chosen, setPage] = useState(1);
  const lastPage = Math.max(1, Math.ceil(rows.length / PER_PAGE));
  const page = Math.min(chosen, lastPage);

  return { rows: rows.slice((page - 1) * PER_PAGE, page * PER_PAGE), page, lastPage, setPage };
}

/** The posts that will be created, with their times in the timezone of the file. */
export function CsvPostsTable({ posts, zone }: { posts: ReadyRow[]; zone: string }) {
  const { rows, page, lastPage, setPage } = usePage(posts);

  return (
    <div className="min-w-0">
      <Table className={cn("min-w-[34rem]", DATA_TABLE_CLASS)}>
        <TableHeader className={DATA_TABLE_HEADER_CLASS}>
          <TableRow>
            <TableHead className="w-28">Social</TableHead>
            <TableHead>Content</TableHead>
            <TableHead className="w-64">Scheduled at</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => {
            return (
              <TableRow key={row.line}>
                <TableCell>
                  <span className="flex items-center gap-1">
                    {row.accounts.slice(0, MAX_AVATARS).map((account) => {
                      return (
                        <span key={account.id} title={account.display_name}>
                          <AccountAvatar
                            social={account.social}
                            src={account.avatar}
                            name={account.display_name}
                            size="xs"
                            announceNetwork
                          />
                        </span>
                      );
                    })}
                    {row.accounts.length > MAX_AVATARS && (
                      <span className="text-xs text-muted-foreground tabular-nums">
                        +{row.accounts.length - MAX_AVATARS}
                      </span>
                    )}
                  </span>
                </TableCell>
                <TableCell>
                  <span className="flex items-center gap-3">
                    <span className="min-w-0 truncate" title={row.text}>
                      {row.text || <span className="text-muted-foreground">No text</span>}
                    </span>
                    {row.mediaCount > 0 && (
                      <span
                        className="ml-auto flex shrink-0 items-center gap-1 text-xs text-muted-foreground tabular-nums"
                        title={row.mediaCount === 1 ? "1 file" : `${row.mediaCount} files`}
                      >
                        <ImageIcon className="size-3.5" aria-label="Images and videos" />
                        {row.mediaCount}
                      </span>
                    )}
                  </span>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground tabular-nums">
                  <span className="flex items-center gap-2">
                    {row.at !== null &&
                      DateTime.fromMillis(row.at, { zone }).toLocaleString(
                        DateTime.DATETIME_MED_WITH_WEEKDAY,
                      )}
                    {row.payload.is_draft && <Badge variant="secondary">Draft</Badge>}
                  </span>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <TablePagination page={page} lastPage={lastPage} onPage={setPage} />
    </div>
  );
}

/** Rows of the file that don't become posts, with the reason. */
export function CsvNotesTable({ notes }: { notes: RowNote[] }) {
  const { rows, page, lastPage, setPage } = usePage(notes);

  return (
    <div className="min-w-0">
      <Table className={cn("min-w-[36rem]", DATA_TABLE_CLASS)}>
        <TableHeader className={DATA_TABLE_HEADER_CLASS}>
          <TableRow>
            <TableHead className="w-24">Row</TableHead>
            <TableHead>Content</TableHead>
            <TableHead className="w-1/2">Reason</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((note) => {
            return (
              <TableRow key={note.line}>
                <TableCell className="text-muted-foreground tabular-nums">{note.line}</TableCell>
                <TableCell className="truncate" title={note.text}>
                  {note.text || "—"}
                </TableCell>
                <TableCell className="py-2.5 text-sm whitespace-normal text-muted-foreground">
                  {note.message}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <TablePagination page={page} lastPage={lastPage} onPage={setPage} />
    </div>
  );
}
