import { useForm } from "@inertiajs/react";
import { hasReachedLimit } from "@/shared/lib/quota";

interface UseImportAccountsArgs {
  token: string;
  pages: { sid: string }[];
  unavailableSids: string[];
  existingSids: string[];
  remainingQuota: number | null;
  /**
   * Whether the pages the space already has start out selected. A client should only
   * share what they select.
   */
  preselectExisting?: boolean;
}

/** Select the pages to import, within the plan's limit. */
export function useImportAccounts({
  token,
  pages,
  unavailableSids,
  existingSids,
  remainingQuota,
  preselectExisting = true,
}: UseImportAccountsArgs) {
  // Include the disconnected pages, because a reconnect is meant to restore them.
  const { data, setData, post, processing } = useForm<{ selected_sids: string[] }>({
    selected_sids: (preselectExisting ? existingSids : []).filter((sid) => {
      return (
        pages.some((p) => {
          return p.sid === sid;
        }) && !unavailableSids.includes(sid)
      );
    }),
  });

  const consumesQuota = (sid: string) => {
    return !existingSids.includes(sid);
  };

  const newSelectedCount = data.selected_sids.filter(consumesQuota).length;
  const atQuotaCap = hasReachedLimit(newSelectedCount, remainingQuota);

  const toggle = (sid: string) => {
    if (unavailableSids.includes(sid)) {
      return;
    }

    const isSelected = data.selected_sids.includes(sid);

    if (!isSelected && atQuotaCap && consumesQuota(sid)) {
      return;
    }

    setData(
      "selected_sids",
      isSelected
        ? data.selected_sids.filter((s) => {
            return s !== sid;
          })
        : [...data.selected_sids, sid],
    );
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    post(`/oauth/import/${token}`);
  };

  return {
    selectedSids: data.selected_sids,
    atQuotaCap,
    consumesQuota,
    toggle,
    submit,
    processing,
  };
}
