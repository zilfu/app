import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@zilfu/design/collapsible";
import { Select } from "@zilfu/design/select";
import { ChevronRightIcon } from "lucide-react";
import { useState } from "react";
import { cn } from "@/shared/lib/utils";
import { type PlatformId, platformNetworkName } from "@/shared/platforms/registry";
import { type Column, type ColumnRole, columnOf, ROLE_LABEL } from "../domain/csv-columns";

const ROLE_OPTIONS = Object.entries(ROLE_LABEL).map(([value, label]) => {
  return { value, label };
});

/** The options of one column. A network's TRUE and FALSE only fit the column they are in. */
function optionsFor(original: ColumnRole) {
  if (!original.startsWith("flag:")) {
    return ROLE_OPTIONS;
  }

  const network = platformNetworkName(original.slice("flag:".length) as PlatformId);

  return [{ value: original, label: `Post to ${network}` }, ...ROLE_OPTIONS];
}

/** Shows what every column of the file is used for. Closed while the main ones are found. */
export function CsvImportColumns({
  columns,
  detected,
  onChange,
}: {
  columns: Column[];
  /** The roles that were found first. */
  detected: Column[];
  onChange: (index: number, role: ColumnRole) => void;
}) {
  const hasText = columnOf(columns, "text") !== -1;

  const [open, setOpen] = useState(!hasText || columnOf(columns, "date") === -1);

  const used = columns.filter((column) => {
    return column.role !== "skip";
  }).length;

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger className="flex w-full items-center gap-1.5 text-sm font-semibold">
        <ChevronRightIcon
          className={cn("size-4 text-muted-foreground transition-transform", open && "rotate-90")}
        />
        Columns
        <span className="ml-auto text-xs font-normal text-muted-foreground tabular-nums">
          {used} of {columns.length} used
        </span>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ul className="flex flex-col gap-3 pt-4">
          {columns.map((column, position) => {
            return (
              <li key={column.index} className="grid grid-cols-2 items-center gap-3">
                <div className="min-w-0 text-sm">
                  <p className="truncate font-medium" title={column.name}>
                    {column.name}
                  </p>
                  <p className="truncate text-xs text-muted-foreground" title={column.example}>
                    {column.example || "Empty"}
                  </p>
                </div>
                <Select
                  value={column.role}
                  onValueChange={(role) => {
                    return onChange(column.index, role as ColumnRole);
                  }}
                  options={optionsFor(detected[position].role)}
                  searchable={false}
                  aria-label={`Use ${column.name} as`}
                  className="w-full"
                />
              </li>
            );
          })}
        </ul>
      </CollapsibleContent>
      {!hasText && (
        <p role="alert" className="pt-3 text-sm text-destructive">
          Choose the column that holds the text of your posts.
        </p>
      )}
    </Collapsible>
  );
}
