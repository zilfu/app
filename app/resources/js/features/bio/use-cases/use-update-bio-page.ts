import { router } from "@inertiajs/react";
import { useSpace } from "@/shared/hooks/use-space";
import type { BioPage } from "../types";

export type BioPageUpdate = Partial<
  Pick<BioPage, "title" | "description" | "theme" | "settings" | "is_enabled">
>;

interface Callbacks {
  onSuccess?: () => void;
  onError?: (errors: Record<string, string>) => void;
  onFinish?: () => void;
}

/** Save some of the bio page's attributes. */
export function useUpdateBioPage() {
  const { space } = useSpace();

  const update = (data: BioPageUpdate, callbacks: Callbacks = {}) => {
    // Async, so that it neither cancels another visit nor is cancelled by one.
    router.put(`/spaces/${space?.id}/bio`, data, {
      async: true,
      preserveScroll: true,
      ...callbacks,
    });
  };

  return { update };
}
