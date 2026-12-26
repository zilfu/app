import { useCallback, useEffect, useRef, useState } from "react";
import { $fetch } from "@/shared/lib/api";
import type { Account } from "@/shared/types";
import { DEFAULT_METADATA, type PostMetadata } from "../domain/post-composer";

export type Board = { id: string; name: string };

/** The initial state, for when the sheet opens. */
export type AccountsSeed = {
  selectedIds: string[];
  /** The settings of each account, by its id. */
  metadata?: Record<string, PostMetadata>;
};

/**
 * The state of each account: whether it is selected, its own text, its settings and its
 * Pinterest boards.
 */
export function useComposerAccounts(
  spaceId: number | string,
  accounts: Account[],
  /** Also used for the first render, which comes before the effect. */
  initialSelectedIds: () => string[],
) {
  const [selectedIds, setSelectedIds] = useState<string[]>(initialSelectedIds);
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [metadata, setMetadata] = useState<Record<string, PostMetadata>>({});
  const [disclosure, setDisclosure] = useState<Record<string, boolean>>({});
  const [boards, setBoards] = useState<Record<string, Board[]>>({});

  /** A ref, because `boards` would make the effect depend on itself. */
  const boardsRequested = useRef<Set<string>>(new Set());

  const reset = useCallback((seed: AccountsSeed) => {
    setSelectedIds(seed.selectedIds);
    setOverrides({});
    setMetadata(seed.metadata ?? {});
    setDisclosure(
      Object.fromEntries(
        Object.entries(seed.metadata ?? {}).map(([id, meta]) => {
          return [id, meta.branded_content || meta.brand_organic];
        }),
      ),
    );
    setBoards({});
    boardsRequested.current = new Set();
  }, []);

  const resetOverride = useCallback((id: string) => {
    return setOverrides((current) => {
      const next = { ...current };

      delete next[id];

      return next;
    });
  }, []);

  /**
   * Select or deselect an account, and return what happened.
   *
   * Its own text is dropped when it is deselected.
   */
  const toggle = useCallback(
    (id: string) => {
      const removed = selectedIds.includes(id);

      setSelectedIds(
        removed
          ? selectedIds.filter((value) => {
              return value !== id;
            })
          : [...selectedIds, id],
      );

      if (removed) {
        resetOverride(id);
      }

      return { removed };
    },
    [selectedIds, resetOverride],
  );

  /** Replace the whole selection in one update. */
  const select = useCallback(
    (ids: string[]) => {
      for (const id of selectedIds) {
        if (!ids.includes(id)) {
          resetOverride(id);
        }
      }

      setSelectedIds(ids);

      return {
        added: ids.some((id) => {
          return !selectedIds.includes(id);
        }),
      };
    },
    [selectedIds, resetOverride],
  );

  const setOverride = useCallback((id: string, value: string) => {
    return setOverrides((current) => {
      return { ...current, [id]: value };
    });
  }, []);

  const updateMeta = useCallback((id: string, fn: (previous: PostMetadata) => PostMetadata) => {
    return setMetadata((current) => {
      return { ...current, [id]: fn(current[id] ?? DEFAULT_METADATA) };
    });
  }, []);

  const patchMeta = useCallback(
    (id: string, patch: Partial<PostMetadata>) => {
      return updateMeta(id, (previous) => {
        return { ...previous, ...patch };
      });
    },
    [updateMeta],
  );

  const setDisclosureFor = useCallback(
    (id: string, checked: boolean) => {
      setDisclosure((current) => {
        return { ...current, [id]: checked };
      });

      // Closing the disclosure also clears its answers.
      if (!checked) {
        patchMeta(id, { branded_content: false, brand_organic: false });
      }
    },
    [patchMeta],
  );

  /**
   * Load the boards of each Pinterest account and select the first one, because a pin
   * needs a board.
   *
   * Only once per account. A failed request is repeated with the next change.
   */
  useEffect(() => {
    selectedIds
      .map((id) => {
        return accounts.find((account) => {
          return String(account.id) === id;
        });
      })
      .filter((account): account is Account => {
        return !!account && account.social === "pinterest";
      })
      .filter((account) => {
        return !boardsRequested.current.has(String(account.id));
      })
      .forEach((account) => {
        const id = String(account.id);

        boardsRequested.current.add(id);

        $fetch<{ data: Board[] }>(`/spaces/${spaceId}/accounts/${account.id}/boards`)
          .then((json) => {
            setBoards((current) => {
              return { ...current, [id]: json.data };
            });

            if (json.data.length === 0) {
              return;
            }

            setMetadata((current) => {
              const meta = current[id] ?? DEFAULT_METADATA;

              return meta.board_id
                ? current
                : { ...current, [id]: { ...meta, board_id: json.data[0].id } };
            });
          })
          .catch(() => {
            boardsRequested.current.delete(id);
            setBoards((current) => {
              return { ...current, [id]: [] };
            });
          });
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedIds]);

  return {
    selectedIds,
    overrides,
    metadata,
    disclosure,
    boards,
    reset,
    toggle,
    select,
    setOverride,
    resetOverride,
    updateMeta,
    patchMeta,
    setDisclosure: setDisclosureFor,
    metaFor: (id: string) => {
      return metadata[id] ?? DEFAULT_METADATA;
    },
  };
}
