import { router } from "@inertiajs/react";
import { useCallback } from "react";
import type { ViewMode } from "../types";

/** The calendar isn't one of these, because it loads its own posts. */
const LIST_VIEWS = new Set<ViewMode>(["feed", "table"]);

/**
 * Change the view.
 *
 * The feed and the table share `posts`, but the feed adds pages and the table replaces
 * them, so start again at the first page.
 */
export function useChangeView(
  current: ViewMode,
  setView: (view: ViewMode) => void,
): (next: ViewMode) => void {
  return useCallback(
    (next: ViewMode) => {
      if (next === current) {
        return;
      }

      setView(next);

      if (LIST_VIEWS.has(current) && LIST_VIEWS.has(next)) {
        router.reload({ only: ["posts"], reset: ["posts"] });
      }
    },
    [current, setView],
  );
}
