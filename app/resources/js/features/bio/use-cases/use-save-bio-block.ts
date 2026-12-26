import type { FormDataConvertible } from "@inertiajs/core";
import { router } from "@inertiajs/react";
import { useSpace } from "@/shared/hooks/use-space";
import type { BlockContent } from "../domain/blocks";
import type { BioBlock } from "../types";

interface Callbacks {
  onSuccess?: () => void;
  onError?: (errors: Record<string, string>) => void;
  onFinish?: () => void;
}

/** Create a block, or change the content of one. */
export function useSaveBioBlock() {
  const { space } = useSpace();

  const save = (
    {
      block,
      type,
      content,
    }: {
      block: BioBlock | null;
      type: BioBlock["type"];
      content: BlockContent;
    },
    callbacks: Callbacks = {},
  ) => {
    const url = `/spaces/${space?.id}/bio/blocks`;
    const data = { content: content as FormDataConvertible };

    // Async, so that it neither cancels another visit nor is cancelled by one.
    const options = { async: true, preserveScroll: true, ...callbacks };

    if (block) {
      router.put(`${url}/${block.id}`, data, options);
    } else {
      router.post(url, { type, ...data }, options);
    }
  };

  return { save };
}
