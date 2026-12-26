import { describe, expect, it } from "vitest";
import type { Post } from "@/shared/types";
import { isStory, livePermalink } from "./stories";

const LINK = "https://instagram.com/stories/1";
const PUBLISHED_AT = "2026-08-20T10:00:00Z";

function post(social: string, metadata: Record<string, unknown>) {
  return { account: { social }, metadata, published_at: PUBLISHED_AT } as unknown as Post;
}

describe("isStory", () => {
  it("only trusts the setting on a network that has stories", () => {
    expect(isStory(post("instagram", { post_type: "story" }))).toBe(true);
    expect(isStory(post("instagram", { post_type: "campaign" }))).toBe(false);
    expect(isStory(post("threads", { post_type: "story" }))).toBe(false);
  });
});

describe("livePermalink", () => {
  const after = (hours: number) => {
    return new Date(PUBLISHED_AT).getTime() + hours * 60 * 60 * 1000;
  };

  it("drops the link of a story once it is gone from the network", () => {
    const story = post("instagram", { post_type: "story", permalink: LINK });

    expect(livePermalink(story, after(23))).toBe(LINK);
    expect(livePermalink(story, after(24))).toBeNull();
  });

  it("keeps the link of a post", () => {
    expect(livePermalink(post("instagram", { permalink: LINK }), after(1000))).toBe(LINK);
    expect(livePermalink(post("instagram", {}), after(1))).toBeNull();
  });
});
