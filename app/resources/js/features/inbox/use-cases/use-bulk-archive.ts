import { router } from "@inertiajs/react";
import { toast } from "sonner";
import { COUNT_PROPS } from "../domain/reload";
import { INBOX_STATUS } from "../domain/status";

/** How long an archive stays undoable. */
export const UNDO_DURATION_MS = 10_000;

/** Archive or reopen conversations. The UI calls it "Ignore", and offers to undo it. */
export function useBulkArchive(spaceId: number) {
  const setStatus = (ids: number[], status: number, opts?: { onSuccess?: () => void }) => {
    router.patch(
      `/spaces/${spaceId}/inbox/bulk`,
      { ids, status },
      {
        preserveScroll: true,
        preserveState: true,
        // Request the list here, because closing the conversation would cancel a deferred
        // reload.
        only: ["comments", ...COUNT_PROPS],
        reset: ["comments"],
        onSuccess: opts?.onSuccess,
      },
    );
  };

  const bulkReopen = (ids: number[], opts?: { onSuccess?: () => void }) => {
    return setStatus(ids, INBOX_STATUS.Open, opts);
  };

  const bulkArchive = (ids: number[], opts?: { onSuccess?: () => void }) => {
    setStatus(ids, INBOX_STATUS.Archived, {
      onSuccess: () => {
        opts?.onSuccess?.();
        toast(ids.length === 1 ? "Conversation ignored." : `${ids.length} conversations ignored.`, {
          duration: UNDO_DURATION_MS,
          action: {
            label: "Undo",
            onClick: () => {
              return bulkReopen(ids);
            },
          },
        });
      },
    });
  };

  return { bulkArchive, bulkReopen };
}
