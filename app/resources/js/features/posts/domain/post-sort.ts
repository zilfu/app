import type { SortOption, StatusTab } from "../types";

/**
 * Get the default sort of a tab.
 *
 * Mirrors the default in `routes/web.php`.
 */
export function defaultSort(tab: StatusTab): SortOption {
  return tab === "sent" ? "newest" : "oldest";
}
