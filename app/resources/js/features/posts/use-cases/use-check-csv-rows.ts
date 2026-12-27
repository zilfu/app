import { useEffect, useMemo, useState } from "react";
import { $fetch } from "@/shared/lib/api";
import type { ReadyRow, RowPayload } from "../domain/csv-rows";

/** The rows sent in one request, so that a long file doesn't time out. */
const CHUNK = 100;

/** How long the choices must stay the same before the rows are checked. */
const DELAY_MS = 400;

export type ServerProblem = {
  line: number;
  message: string;
  /** Whether the post is in Zilfu already, so there is nothing to fix. */
  duplicate: boolean;
};

type Check = {
  rows: ReadyRow[];
  /** The problem of each row, by its line. */
  problems: Map<number, ServerProblem>;
  failed: boolean;
};

async function check(spaceId: number, rows: RowPayload[], signal: AbortSignal) {
  const problems = new Map<number, ServerProblem>();

  for (let start = 0; start < rows.length; start += CHUNK) {
    const { data } = await $fetch<{ data: ServerProblem[] }>(
      `/spaces/${spaceId}/csv-imports/check`,
      { method: "POST", body: { rows: rows.slice(start, start + CHUNK) }, signal },
    );

    data.forEach((problem) => {
      problems.set(problem.line, problem);
    });
  }

  return problems;
}

/**
 * Check the rows on the server, with the rules of a new post.
 *
 * Runs again after every change, and only returns the result of the current rows.
 */
export function useCheckCsvRows(spaceId: number, rows: ReadyRow[]) {
  const [result, setResult] = useState<Check | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (rows.length === 0) {
      return;
    }

    const abort = new AbortController();

    const timer = setTimeout(() => {
      const payloads = rows.map((row) => {
        return row.payload;
      });

      check(spaceId, payloads, abort.signal)
        .then((problems) => {
          if (!abort.signal.aborted) {
            setResult({ rows, problems, failed: false });
          }
        })
        .catch(() => {
          if (!abort.signal.aborted) {
            setResult({ rows, problems: new Map(), failed: true });
          }
        });
    }, DELAY_MS);

    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [spaceId, rows, attempt]);

  const current = result?.rows === rows ? result : null;

  return useMemo(() => {
    return {
      checking: rows.length > 0 && current === null,
      failed: current?.failed ?? false,
      problems: current?.problems ?? new Map<number, ServerProblem>(),
      retry: () => {
        setResult(null);
        setAttempt((value) => {
          return value + 1;
        });
      },
    };
  }, [rows.length, current]);
}
