import { useForm } from "@inertiajs/react";
import { useMemo, useRef } from "react";
import type { Account } from "@/shared/types";
import {
  type ComposerErrors,
  composerErrorsFromForm,
  type ComposerRefusalKey,
} from "../domain/composer-errors";
import type { ComposerDraft } from "../domain/post-composer";

/**
 * The placeholder of the form. `transform` builds the real data, which Inertia's types
 * don't allow.
 */
type CreatePostForm = {
  space_id: number | string;
  is_draft: boolean;
  at: number | undefined;
  items: {
    account_id: string;
    social: string;
    main: { content: string; media: { url: string; type: string }[] };
  }[];
};

/**
 * Create a post for every selected account.
 *
 * `transform` builds the request when the form is submitted.
 */
export function useCreatePost({
  spaceId,
  onDone,
}: {
  spaceId: number | string;
  onDone: () => void;
}) {
  const form = useForm<CreatePostForm>({
    space_id: spaceId,
    is_draft: false,
    at: undefined,
    items: [],
  });

  /**
   * The accounts that were sent, in order.
   *
   * Laravel names an account by its position, and the selection may have changed since.
   */
  const submitted = useRef<Account[]>([]);

  const raw = form.errors as Record<string, string>;

  /**
   * Memoized on the errors, because the composer would otherwise compute its marks on
   * every key press.
   */
  const errors = useMemo(() => {
    return composerErrorsFromForm(raw, submitted.current, "create");
  }, [raw]);

  /**
   * Clear every error, because clearErrors() needs exact names.
   *
   * Skipped when there is none, to avoid a render on every key press.
   */
  const clearErrors = () => {
    if (Object.keys(raw).length > 0) {
      form.clearErrors();
    }
  };

  const submit = (draft: ComposerDraft) => {
    submitted.current = draft.items.map(({ account }) => {
      return account;
    });

    form.transform(() => {
      return {
        space_id: spaceId,
        is_draft: draft.mode === "draft",
        at: draft.at,
        ...(draft.comment ? { comment: draft.comment } : {}),
        items: draft.items.map(({ account, content, metadata }) => {
          return {
            account_id: String(account.id),
            social: account.social,
            main: { content, media: draft.media },
            ...(Object.keys(metadata).length > 0 && { metadata }),
          };
        }),
      };
    });

    form.post(`/spaces/${spaceId}/posts`, {
      onSuccess: () => {
        form.reset();
        onDone();
      },
    });
  };

  return {
    errors: errors satisfies ComposerErrors,
    processing: form.processing,
    clearErrors,
    reset: () => {
      return form.reset();
    },
    /** Add an error of the composer itself. */
    refuse: (message: string, key: ComposerRefusalKey = "items") => {
      return form.setError(key, message);
    },
    submit,
  };
}
