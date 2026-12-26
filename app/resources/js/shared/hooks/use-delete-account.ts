import { router } from "@inertiajs/react";
import type { Account } from "@/shared/types";
import { useConfirmation } from "./use-confirmation";

/** Remove an account, after a confirmation. */
export function useDeleteAccount(spaceId: number) {
  const { confirm } = useConfirmation();

  const remove = async (account: Pick<Account, "id" | "display_name">) => {
    if (
      await confirm({
        message: `Delete "${account.display_name}"?`,
        description:
          "The account and its posts are permanently deleted. Content already published remains on the platform.",
        confirmLabel: "Delete",
        destructive: true,
      })
    ) {
      router.delete(`/spaces/${spaceId}/accounts/${account.id}`);
    }
  };

  return { remove };
}
