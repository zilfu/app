import { expect, it } from "vitest";
import { parseCsv } from "./csv";
import { readTable } from "./csv-columns";
import { exampleCsv } from "./csv-example";

it("offers an example that the import understands", () => {
  const table = readTable(parseCsv(exampleCsv(new Date(2027, 0, 1))));

  expect(
    table.columns.map((column) => {
      return column.role;
    }),
  ).toEqual(["date", "network", "text", "media", "link"]);
  expect(table.records).toHaveLength(3);
});
