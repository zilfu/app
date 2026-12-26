import { useForm } from "@inertiajs/react";
import { useSpace } from "@/shared/hooks/use-space";
import type { BioPage } from "../types";

/** Move the bio page to another address. */
export function useChangeBioAddress(bioPage: BioPage) {
  const { space } = useSpace();
  const form = useForm({ slug: bioPage.slug });

  const submit = (opts?: { onSuccess?: () => void }) => {
    form.put(`/spaces/${space?.id}/bio`, {
      preserveScroll: true,
      onSuccess: opts?.onSuccess,
    });
  };

  return { form, submit };
}
