import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@zilfu/design/pagination";

/**
 * The look of the app's list tables.
 *
 * The fixed layout keeps the columns still when the rows change, and makes long text
 * truncate. Add a `min-w-*` so the table scrolls on small screens.
 */
export const DATA_TABLE_CLASS = "table-fixed [&_tbody_tr]:h-12 [&_td]:px-3 [&_th]:px-3";

export const DATA_TABLE_HEADER_CLASS = "eyebrow text-muted-foreground [&_tr]:hover:bg-transparent";

/** For a table as wide as the page, whose outer cells line up with the header. */
export const EDGE_TO_EDGE =
  "[&_td:first-child]:pl-6 [&_td:last-child]:pr-6 [&_th:first-child]:pl-6 [&_th:last-child]:pr-6 [&_[data-slot=empty]]:mx-6 [&_[data-slot=empty]]:w-auto";

export function TablePagination({
  page,
  lastPage,
  onPage,
}: {
  page: number;
  lastPage: number;
  onPage: (page: number) => void;
}) {
  if (lastPage <= 1) {
    return null;
  }

  return (
    <div className="flex items-center justify-between gap-3 px-6 py-4">
      <span className="text-xs text-muted-foreground tabular-nums">
        Page {page} of {lastPage}
      </span>

      <Pagination className="mx-0 w-auto justify-end">
        <PaginationContent>
          {page > 1 && (
            <PaginationItem>
              <PaginationPrevious
                onClick={() => {
                  return onPage(page - 1);
                }}
              />
            </PaginationItem>
          )}
          {page < lastPage && (
            <PaginationItem>
              <PaginationNext
                onClick={() => {
                  return onPage(page + 1);
                }}
              />
            </PaginationItem>
          )}
        </PaginationContent>
      </Pagination>
    </div>
  );
}
