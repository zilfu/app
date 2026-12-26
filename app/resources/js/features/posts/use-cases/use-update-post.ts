import { router } from "@inertiajs/react";
import * as Sentry from "@sentry/react";
import { useCallback, useState } from "react";
import { $fetch } from "@/shared/lib/api";
import type { Post, ScheduledComment } from "@/shared/types";
import {
  type ComposerErrors,
  composerErrorsFromForm,
  composerErrorsFromResponse,
  composerIssueId,
  composerIssuesFromMessages,
  type ComposerRefusalKey,
  type ComposerStage,
  NO_COMPOSER_ERRORS,
} from "../domain/composer-errors";
import { type ComposerDraft, ownsMetadata, scheduledCommentAction } from "../domain/post-composer";

/**
 * Update a post.
 *
 * This doesn't use Inertia, because a save can take several requests: the post, its
 * approval and its comment.
 */
export function useUpdatePost({
  spaceId,
  onDone,
}: {
  spaceId: number | string;
  onDone: () => void;
}) {
  const [processing, setProcessing] = useState(false);
  const [errors, setErrors] = useState<ComposerErrors>(NO_COMPOSER_ERRORS);

  const clearErrors = useCallback(() => {
    return setErrors((current) => {
      return current.issues.length === 0 ? current : NO_COMPOSER_ERRORS;
    });
  }, []);

  /** Add an error of the composer itself. */
  const refuse = useCallback((message: string, key: ComposerRefusalKey = "items") => {
    return setErrors(composerErrorsFromForm({ [key]: message }, [], "edit"));
  }, []);

  /** Add errors of the review, which have no field in the composer. */
  const report = useCallback((messages: string[]) => {
    return setErrors(composerIssuesFromMessages(messages, "edit"));
  }, []);

  const submit = async ({
    post,
    draft,
    canPublish,
    goesToApproval,
    existingComment,
  }: {
    post: Post;
    draft: ComposerDraft;
    canPublish: boolean;
    goesToApproval: boolean;
    existingComment: ScheduledComment | null;
  }) => {
    const item = draft.items[0];

    if (!item) {
      return;
    }

    setProcessing(true);
    setErrors(NO_COMPOSER_ERRORS);

    /**
     * The request that is running. The post and the comment both name their text
     * `content`.
     */
    let stage: ComposerStage = "post";

    /** Whether the post was saved. If a later request fails, the page must still reload. */
    let saved = false;

    try {
      const body: Record<string, unknown> = { content: item.content, media: draft.media };

      // Without publish rights, leave out the date so that the post keeps it.
      if (canPublish) {
        body.is_draft = draft.mode === "draft";
        body.at = draft.at;
      }

      /** Sent even when empty, because the server only clears the settings that way. */
      if (ownsMetadata(item.account)) {
        body.metadata = item.metadata;
      }

      await $fetch(`/spaces/${spaceId}/posts/${post.id}`, { method: "PUT", body });

      saved = true;

      if (goesToApproval) {
        await $fetch(`/spaces/${spaceId}/reviews/submit`, {
          method: "POST",
          body: { post_id: post.id, at: draft.at ?? null },
        });
      }

      stage = "comment";

      await syncComment({ spaceId, postId: post.id, existingComment, draft });

      onDone();
    } catch (error) {
      const parsed = composerErrorsFromResponse(error, {
        submitted: [item.account],
        stage,
        scope: "edit",
      });

      // The server didn't explain the failure, so report it.
      if (parsed === null) {
        Sentry.captureException(error);
        setErrors({
          issues: [
            {
              id: composerIssueId("edit", 0),
              message: "Something went wrong saving this post. Try again in a moment.",
              accountIds: [],
            },
          ],
        });

        return;
      }

      setErrors(parsed);
    } finally {
      if (saved) {
        router.reload({ only: ["posts", "counts"] });
      }

      setProcessing(false);
    }
  };

  /**
   * Cancel the comment without saving the post, and return whether it worked.
   *
   * The server refuses once the comment is being published.
   */
  const cancelComment = useCallback(
    async (commentId: number) => {
      try {
        await $fetch(`/spaces/${spaceId}/comments/${commentId}`, { method: "DELETE" });
      } catch (error) {
        const parsed = composerErrorsFromResponse(error, { stage: "comment", scope: "edit" });

        if (parsed === null) {
          Sentry.captureException(error);
          setErrors({
            issues: [
              {
                id: composerIssueId("edit", 0),
                message: "Something went wrong cancelling this comment. Try again in a moment.",
                field: "comment",
                accountIds: [],
              },
            ],
          });

          return false;
        }

        setErrors(parsed);

        return false;
      }

      router.reload({ only: ["posts", "counts"] });

      return true;
    },
    [spaceId],
  );

  return { errors, processing, clearErrors, refuse, report, submit, cancelComment };
}

async function syncComment({
  spaceId,
  postId,
  existingComment,
  draft,
}: {
  spaceId: number | string;
  postId: number;
  existingComment: ScheduledComment | null;
  draft: ComposerDraft;
}) {
  const action = scheduledCommentAction(existingComment, draft.comment);

  if (action === "none") {
    return;
  }

  if (action === "create") {
    await $fetch(`/spaces/${spaceId}/posts/${postId}/comment`, {
      method: "POST",
      body: draft.comment,
    });

    return;
  }

  const url = `/spaces/${spaceId}/comments/${existingComment!.id}`;

  if (action === "delete") {
    await $fetch(url, { method: "DELETE" });

    return;
  }

  await $fetch(url, { method: "PUT", body: draft.comment });
}
