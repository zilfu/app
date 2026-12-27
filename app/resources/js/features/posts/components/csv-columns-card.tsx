import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@zilfu/design/card";
import { Select } from "@zilfu/design/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@zilfu/design/table";
import { type PlatformId, platformNetworkName } from "@/shared/platforms/registry";
import { type Column, type ColumnRole, ROLE_LABEL } from "../domain/csv-columns";

const ROLE_OPTIONS = Object.entries(ROLE_LABEL).map(([value, label]) => {
  return { value, label };
});

/** The options of one column. A network's TRUE and FALSE only fit the column they are in. */
function optionsFor(column: Column, original: ColumnRole) {
  if (!original.startsWith("flag:")) {
    return ROLE_OPTIONS;
  }

  const network = platformNetworkName(original.slice("flag:".length) as PlatformId);

  return [{ value: original, label: `Post to ${network}` }, ...ROLE_OPTIONS];
}

/** Shows what every column of the file is used for. */
export function CsvColumnsCard({
  columns,
  detected,
  onChange,
}: {
  columns: Column[];
  /** The roles that were found first. */
  detected: Column[];
  onChange: (index: number, role: ColumnRole) => void;
}) {
  const hasText = columns.some((column) => {
    return column.role === "text";
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Columns</CardTitle>
        <CardDescription>Check what each column of your file is used for.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {!hasText && (
          <p role="alert" className="text-sm text-destructive">
            Choose the column that holds the text of your posts.
          </p>
        )}
        <div className="-mx-4 -mb-4 max-h-96 overflow-y-auto border-t">
          <Table className="table-fixed">
            <TableHeader>
              <TableRow>
                <TableHead className="w-2/5 sm:w-1/3">Your file</TableHead>
                <TableHead className="hidden sm:table-cell">Example</TableHead>
                <TableHead className="w-3/5 sm:w-52">Use as</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {columns.map((column, position) => {
                return (
                  <TableRow key={column.index}>
                    <TableCell className="truncate font-medium" title={column.name}>
                      {column.name}
                    </TableCell>
                    <TableCell
                      className="hidden truncate text-muted-foreground sm:table-cell"
                      title={column.example}
                    >
                      {column.example || "Empty"}
                    </TableCell>
                    <TableCell>
                      <Select
                        value={column.role}
                        onValueChange={(role) => {
                          return onChange(column.index, role as ColumnRole);
                        }}
                        options={optionsFor(column, detected[position].role)}
                        searchable={false}
                        aria-label={`Use ${column.name} as`}
                        className="w-full"
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
