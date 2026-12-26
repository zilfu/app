import type { Media, Post } from "@/shared/types";

/** The networks that have Stories. Mirrors App\Support\Story. */
const STORY_SOCIALS = new Set(["instagram", "facebook"]);

/** The `post_type` setting that publishes a post as a Story. */
export const STORY_POST_TYPE = "story";

/** The longest video that a Story takes. */
export const STORY_VIDEO_SECONDS = 60;

const STORY_SHAPE = 9 / 16;

const STORY_LIFETIME_MS = 24 * 60 * 60 * 1000;

export function supportsStories(social: string): boolean {
  return STORY_SOCIALS.has(social);
}

/** Get the name of the network's media limits, because a Story has its own. */
export function limitsKeyFor(social: string, story: boolean): string {
  return story ? `${social}_story` : social;
}

/**
 * Whether the file has the 9:16 shape of a phone screen.
 *
 * Also true for a file without a known size, because there is nothing to say about it.
 */
export function fillsStory({ width, height }: Pick<Media, "width" | "height">): boolean {
  return !width || !height || Math.abs(width / height - STORY_SHAPE) < 0.01;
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
