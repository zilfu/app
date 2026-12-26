import { useCallback, useState } from "react";
import type { ScheduledComment } from "@/shared/types";
import { DEFAULT_COMMENT_DELAY_MINUTES } from "../domain/post-composer";

/** The comment to publish after the post. It is open when the post already has one. */
export function useComposerComment() {
  const [existing, setExisting] = useState<ScheduledComment | null>(null);
  const [content, setContent] = useState("");
  const [delayMinutes, setDelayMinutes] = useState<number>(DEFAULT_COMMENT_DELAY_MINUTES);
  const [open, setOpen] = useState(false);

  const reset = useCallback((comment: ScheduledComment | null) => {
    setExisting(comment);
    setContent(comment?.content ?? "");
    setDelayMinutes(comment?.delay_minutes ?? DEFAULT_COMMENT_DELAY_MINUTES);
    setOpen(Boolean(comment));
  }, []);

  return {
    existing,
    content,
    setContent,
    delayMinutes,
    setDelayMinutes,
    open,
    setOpen,
    reset,
    /** Get the trimmed text, or null when there is none. */
    draft: () => {
      const trimmed = content.trim();

      return trimmed === "" ? null : { content: trimmed, delay_minutes: delayMinutes };
    },
  };
}
