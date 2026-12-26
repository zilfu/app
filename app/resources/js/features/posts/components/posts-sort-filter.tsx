import { ArrowUpDownIcon } from "lucide-react";
import { SingleSelectFilter } from "@/components/single-select-filter";
import type { SortOption, StatusTab } from "../types";

/**
 * Get the options. "Newest" and "oldest" use the date of the tab, which is the publish
 * date for Sent and the scheduled one elsewhere.
 */
function sortOptions(tab: StatusTab): { value: SortOption; label: string }[] {
  // Only Sent looks back, and the others list what publishes next.
  const upcoming = tab !== "sent";

  return [
    { value: "newest", label: upcoming ? "Furthest out" : "Newest first" },
    { value: "oldest", label: upcoming ? "Next up first" : "Oldest first" },
    { value: "created", label: "Recently created" },
    { value: "updated", label: "Recently updated" },
  ];
}

export function PostsSortFilter({
  value,
  tab,
  onChange,
}: {
  value: SortOption;
  tab: StatusTab;
  onChange: (sort: SortOption) => void;
}) {
  return (
    <SingleSelectFilter
      options={sortOptions(tab)}
      value={value}
      onChange={onChange}
      icon={ArrowUpDownIcon}
      label="Sort posts"
    />
  );
}
