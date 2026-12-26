import { router } from "@inertiajs/react";
import { useConfirmation } from "@/shared/hooks/use-confirmation";

/**
 * Delete several users, after a confirmation. The server skips the ones who pay, and
 * yourself.
 */
export function useDeleteUsers() {
  const { confirm } = useConfirmation();

  const removeMany = async (ids: number[], options: { onSuccess?: () => void } = {}) => {
    const noun = ids.length === 1 ? "user" : "users";

    if (
      await confirm({
        message: `Delete ${ids.length} ${noun}?`,
        description:
          "This permanently removes their spaces, accounts, posts and media. Users on a paid plan are skipped.",
        confirmLabel: "Delete",
        destructive: true,
      })
    ) {
      router.delete("/backoffice/users", {
        data: { ids },
        preserveScroll: true,
        onSuccess: options.onSuccess,
      });
    }
  };

  return { removeMany };
}
