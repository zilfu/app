import { router } from "@inertiajs/react";

export function useDeleteSlot(spaceId: number) {
  const remove = (slotId: number) => {
    router.delete(`/spaces/${spaceId}/slots/${slotId}`, { preserveScroll: true });
  };

  return { remove };
}
