import type { Post } from "@/shared/types";

/** The networks that have Stories. Mirrors App\Support\Story. */
const STORY_SOCIALS = new Set(["instagram", "facebook"]);

/** The `post_type` setting that publishes a post as a Story. */
export const STORY_POST_TYPE = "story";

const STORY_LIFETIME_MS = 24 * 60 * 60 * 1000;

export function supportsStories(social: string): boolean {
  return STORY_SOCIALS.has(social);
}

/** Get the name of the network's media limits, because a Story has its own. */
export function limitsKeyFor(social: string, story: boolean): string {
  return story ? `${social}_story` : social;
}

type PostLike = Pick<Post, "metadata" | "published_at"> & { account?: { social: string } | null };

export function isStory(post: PostLike): boolean {
  return (
    supportsStories(post.account?.social ?? "") && post.metadata?.post_type === STORY_POST_TYPE
  );
}

/** Get the link to the live post. A Story has none once its 24 hours are over. */
export function livePermalink(post: PostLike, now = Date.now()): string | null {
  const permalink = post.metadata?.permalink;

  if (typeof permalink !== "string" || permalink === "") {
    return null;
  }

  const expired =
    isStory(post) &&
    post.published_at != null &&
    new Date(post.published_at).getTime() + STORY_LIFETIME_MS <= now;

  return expired ? null : permalink;
}
