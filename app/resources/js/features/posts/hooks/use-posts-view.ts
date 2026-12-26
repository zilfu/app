import { useState } from "react";
import { useStorage } from "@/shared/hooks/use-storage";
import type { ViewMode } from "../types";

const STORAGE_KEY = "posts:view";

const VIEW_MODES = new Set<ViewMode>(["table", "calendar", "feed"]);

/**
 * Use the view of a `?view=` link, and remove it from the URL.
 *
 * It would otherwise override the user's choice on the next reload.
 */
function consumeViewParam(): void {
  const params = new URLSearchParams(window.location.search);
  const view = params.get("view");

  if (!view || !VIEW_MODES.has(view as ViewMode)) {
    return;
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(view));
  params.delete("view");

  const query = params.toString();

  // Keep the state, because Inertia needs it for the back button.
  window.history.replaceState(
    window.history.state,
    "",
    `${window.location.pathname}${query ? `?${query}` : ""}`,
  );
}

/**
 * The view of the posts. A `?view=` link comes before the stored one.
 *
 * It is read before the first render, so the stored view never loads.
 */
export function usePostsView(): [ViewMode, (view: ViewMode) => void] {
  useState(consumeViewParam);

  return useStorage<ViewMode>(STORAGE_KEY, "calendar");
}
