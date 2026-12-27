import { router } from "@inertiajs/react";
import { useState } from "react";
import type { RowPayload } from "../domain/csv-rows";

/** Send the rows, and open the page that shows their progress. */
export function useStartCsvImport(spaceId: number) {
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = (fileName: string, rows: RowPayload[]) => {
    router.post(
      `/spaces/${spaceId}/csv-imports`,
      // Inertia's type has no unknown values, which a post's settings are.
      { file_name: fileName, rows } as never,
      {
        // Keeps the file and the choices when the import is refused.
        preserveState: "errors",
        onStart: () => {
          setProcessing(true);
          setError(null);
        },
        onError: (errors) => {
          return setError(Object.values(errors)[0] ?? "The import could not be started.");
        },
        onFinish: () => {
          return setProcessing(false);
        },
      },
    );
  };

  return { start, processing, error };
}
