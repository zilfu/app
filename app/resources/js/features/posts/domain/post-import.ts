import type { Post } from "@/shared/types";

/** Determine if the post was imported. Those have no scheduled date. */
export function isImported(post: Pick<Post, "metadata">): boolean {
  return Boolean(post.metadata?.imported_at);
}
