export type AvailableSlot = {
  datetime: string;
  timestamp_ms: number;
  label: string;
};

export type ViewMode = "table" | "calendar" | "feed";

export type StatusTab = "errors" | "queue" | "drafts" | "sent";

/**
 * "newest" and "oldest" sort by the date of the tab. "created" and "updated" sort by when
 * the post was written or changed.
 */
export type SortOption = "newest" | "oldest" | "created" | "updated";
