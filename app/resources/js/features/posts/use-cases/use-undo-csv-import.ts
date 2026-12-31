import { router } from "@inertiajs/react";
import { useConfirmation } from "@/shared/hooks/use-confirmation";

/** Delete the posts of an import, after a confirmation. */
export function useUndoCsvImport(spaceId: number) {
  const { confirm } = useConfirmation();

  const undo = async (importId: number) => {
    if (
      await confirm({
        message: "Undo this import?",
        description:
          "This stops the import and deletes its posts, also the ones you have edited since. Posts that are already published stay.",
        confirmLabel: "Undo import",
        destructive: true,
      })
    ) {
      router.delete(`/spaces/${spaceId}/csv-imports/${importId}`);
    }
  };

  return { undo };
}
