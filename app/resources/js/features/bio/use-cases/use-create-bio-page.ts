import { useForm } from "@inertiajs/react";
import { useSpace } from "@/shared/hooks/use-space";
import { suggestAddress } from "../domain/address";

/** Create the space's bio page, starting from the space's name. */
export function useCreateBioPage(initialTheme: string) {
  const { space } = useSpace();

  const form = useForm({
    slug: suggestAddress(space?.name ?? ""),
    title: space?.name ?? "",
    theme: initialTheme,
  });

  const submit = () => {
    form.post(`/spaces/${space?.id}/bio`);
  };

  return { form, submit };
}
