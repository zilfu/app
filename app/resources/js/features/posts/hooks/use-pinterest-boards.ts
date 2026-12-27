import { useEffect, useRef, useState } from "react";
import { $fetch } from "@/shared/lib/api";
import type { Account } from "@/shared/types";
import type { Board } from "./use-composer-accounts";

/** Load the boards of each Pinterest account once, and choose the first one. */
export function usePinterestBoards(spaceId: number, accounts: Account[]) {
  const [boards, setBoards] = useState<Record<string, Board[]>>({});
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const requested = useRef(new Set<string>());

  useEffect(() => {
    accounts.forEach((account) => {
      const id = String(account.id);

      if (account.social !== "pinterest" || requested.current.has(id)) {
        return;
      }

      requested.current.add(id);

      $fetch<{ data: Board[] }>(`/spaces/${spaceId}/accounts/${id}/boards`)
        .then(({ data }) => {
          setBoards((current) => {
            return { ...current, [id]: data };
          });

          if (data.length > 0) {
            setChosen((current) => {
              return { [id]: data[0].id, ...current };
            });
          }
        })
        .catch(() => {
          setBoards((current) => {
            return { ...current, [id]: [] };
          });
        });
    });
  }, [spaceId, accounts]);

  return {
    boards,
    chosen,
    choose: (accountId: string, boardId: string) => {
      return setChosen((current) => {
        return { ...current, [accountId]: boardId };
      });
    },
  };
}
