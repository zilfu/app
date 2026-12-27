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

/** An uploaded CSV file, with the state of its posts. */
export type CsvImportSummary = {
  id: number;
  file_name: string | null;
  created_at: string;
  finished: boolean;
  total: number;
  imported: number;
  failed: number;
};

/** A row that wasn't imported as it was written, and why. */
export type CsvImportNote = {
  id: number;
  line: number;
  /** False when the post was saved in another way, such as a draft. */
  failed: boolean;
  content: string;
  message: string;
};
