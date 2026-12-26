import { router } from "@inertiajs/react";
import { defaultSort } from "../domain/post-sort";
import type { SortOption, StatusTab } from "../types";

/** Change the tab, the accounts or the sort, and start again at the first page. */
export function usePostFilters(filters: {
  tab: StatusTab;
  account_ids: string[];
  sort: SortOption;
}) {
  const applyFilters = (next: { tab?: StatusTab; account_ids?: string[]; sort?: SortOption }) => {
    const tab = next.tab ?? filters.tab;
    const accountIds = next.account_ids ?? filters.account_ids;
    // The default differs per tab, so don't carry it over.
    const chosen = filters.sort === defaultSort(filters.tab) ? undefined : filters.sort;
    const sort = next.sort ?? chosen ?? defaultSort(tab);
    const params: Record<string, string | string[]> = { tab };

    if (accountIds.length > 0) {
      params.account_ids = accountIds;
    }

    if (sort !== defaultSort(tab)) {
      params.sort = sort;
    }

    router.get("/posts", params, {
      preserveState: true,
      preserveScroll: true,
      only: ["posts", "filters", "counts"],
      // Without this, the posts would be added to the current ones.
      reset: ["posts"],
    });
  };

  return { applyFilters };
}
