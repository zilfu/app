import { useState } from "react";
import { decodeCsv, isSpreadsheetFile, parseCsv } from "../domain/csv";
import { type CsvTable, readTable } from "../domain/csv-columns";

/** Larger than any export with a year of posts. */
const MAX_BYTES = 10 * 1024 * 1024;

export type CsvFile = { name: string; table: CsvTable };

/** Read the chosen file in the browser. */
export function useCsvFile() {
  const [file, setFile] = useState<CsvFile | null>(null);
  const [error, setError] = useState<string | null>(null);

  const open = async (chosen: File) => {
    setError(null);

    if (chosen.size > MAX_BYTES) {
      setError("This file is larger than 10 MB. Split it into smaller files.");

      return;
    }

    const buffer = await chosen.arrayBuffer();

    if (isSpreadsheetFile(buffer)) {
      setError("This is an Excel file. In Excel, choose Save As and select CSV UTF-8.");

      return;
    }

    const table = readTable(parseCsv(decodeCsv(buffer)));

    if (table.records.length === 0) {
      setError("This file has no posts. The first row must hold the names of the columns.");

      return;
    }

    setFile({ name: chosen.name, table });
  };

  return {
    file,
    error,
    open,
    close: () => {
      return setFile(null);
    },
  };
}
