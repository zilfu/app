import { Badge } from "@zilfu/design/badge";
import type { CsvImportSummary } from "../types";

/** Shows how far an import is. */
export function CsvImportStatus({ summary }: { summary: CsvImportSummary }) {
  if (!summary.finished) {
    return <Badge variant="secondary">Importing</Badge>;
  }

  return summary.failed > 0 ? (
    <Badge variant="warning">
      {summary.failed} of {summary.total} not imported
    </Badge>
  ) : (
    <Badge variant="success">Done</Badge>
  );
}
