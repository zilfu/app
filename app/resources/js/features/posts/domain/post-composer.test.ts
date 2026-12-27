import { describe, expect, it } from "vitest";
import type { Account, ScheduledComment } from "@/shared/types";
import {
  DEFAULT_METADATA,
  metadataForAccount,
  metadataFromPost,
  ownsMetadata,
  type PostMetadata,
  publishesStory,
  scheduledCommentAction,
} from "./post-composer";

function account(id: number, social: string): Account {
  return { id, social } as Account;
}

function meta(overrides: Partial<PostMetadata> = {}): PostMetadata {
  return { ...DEFAULT_METADATA, ...overrides };
}

describe("metadataForAccount", () => {
  it("sends youtube the four keys it reads and nothing else", () => {
    const sent = metadataForAccount(
      account(1, "youtube"),
      meta({
        title: "Winter menu",
        privacy_status: "unlisted",
        category_id: "26",
        board_id: "should-not-travel",
        topic_tag: "should-not-travel",
      }),
    );

    expect(sent).toEqual({
      title: "Winter menu",
      privacy_status: "unlisted",
      category_id: "26",
      // False must be kept, because it differs from a missing answer.
      made_for_kids: false,
    });
  });

  it("keeps the youtube keys away from every other platform", () => {
    const pinterest = metadataForAccount(
      account(1, "pinterest"),
      meta({ title: "Winter menu", privacy_status: "unlisted", made_for_kids: true }),
    );

    expect(pinterest).toEqual({ title: "Winter menu" });
  });

  it("sends a business profile its button and the link behind it", () => {
    const sent = metadataForAccount(
      account(1, "google_business"),
      meta({ call_to_action: "BOOK", link: "https://example.com/book", title: "stays here" }),
    );

    expect(sent).toEqual({ call_to_action: "BOOK", link: "https://example.com/book" });
  });
});

describe("stories", () => {
  it("sends the format for the networks that have stories only", () => {
    const story = meta({ post_type: "story" });

    expect(metadataForAccount(account(1, "instagram"), story)).toEqual({ post_type: "story" });
    expect(metadataForAccount(account(1, "facebook"), story)).toEqual({ post_type: "story" });
    expect(metadataForAccount(account(1, "x"), story)).toEqual({});
    expect(publishesStory(account(1, "instagram"), story)).toBe(true);
    expect(publishesStory(account(1, "x"), story)).toBe(false);
  });

  it("keeps a post type that was set through the API", () => {
    const stored = metadataFromPost({ post_type: "campaign" });

    expect(publishesStory(account(1, "instagram"), stored)).toBe(false);
    expect(metadataForAccount(account(1, "instagram"), stored)).toEqual({ post_type: "campaign" });
  });
});

describe("ownsMetadata", () => {
  it("separates the platforms with a settings surface from those without", () => {
    expect(
      [
        "threads",
        "tiktok",
        "pinterest",
        "youtube",
        "instagram",
        "facebook",
        "linkedin",
        "google_business",
      ].map((s) => {
        return ownsMetadata(account(1, s));
      }),
    ).toEqual([true, true, true, true, true, true, true, true]);

    expect(ownsMetadata(account(1, "x"))).toBe(false);
  });
});

describe("metadataFromPost", () => {
  it("seeds the youtube keys back off a stored post so a reopened edit keeps them", () => {
    expect(
      metadataFromPost({ title: "Winter menu", privacy_status: "unlisted", made_for_kids: true }),
    ).toMatchObject({
      title: "Winter menu",
      privacy_status: "unlisted",
      made_for_kids: true,
      category_id: "",
    });
  });

  it("brings back the button of a business profile post", () => {
    expect(metadataFromPost({ call_to_action: "CALL" }).call_to_action).toBe("CALL");
    expect(metadataFromPost(null).call_to_action).toBe("");
  });
});

const editable = (overrides: Partial<ScheduledComment> = {}): ScheduledComment => {
  return {
    id: 99,
    content: "more here",
    status: 1,
    delay_minutes: 45,
    scheduled_at: null,
    published_at: null,
    metadata: null,
    post_id: 10,
    account_id: 1,
    created_at: "2026-08-19T10:00:00Z",
    updated_at: "2026-08-19T10:00:00Z",
    ...overrides,
  };
};

describe("scheduledCommentAction", () => {
  it("schedules a comment written on a post that had none", () => {
    expect(scheduledCommentAction(null, { content: "hi", delay_minutes: 45 })).toBe("create");
  });

  it("does nothing when no comment was written and none existed", () => {
    expect(scheduledCommentAction(null, null)).toBe("none");
  });

  it("cancels the comment when its body is cleared", () => {
    expect(scheduledCommentAction(editable(), null)).toBe("delete");
  });

  it("rewrites the comment when its body changed", () => {
    expect(scheduledCommentAction(editable(), { content: "different", delay_minutes: 45 })).toBe(
      "update",
    );
  });

  it("rewrites the comment when only its delay changed", () => {
    expect(scheduledCommentAction(editable(), { content: "more here", delay_minutes: 15 })).toBe(
      "update",
    );
  });

  it("leaves an unchanged comment alone", () => {
    expect(scheduledCommentAction(editable(), { content: "more here", delay_minutes: 45 })).toBe(
      "none",
    );
  });

  it("never touches a comment that has passed the point of editing", () => {
    for (const status of [2, 3, 4, 5, 6]) {
      expect(scheduledCommentAction(editable({ status }), null)).toBe("none");
      expect(scheduledCommentAction(editable({ status }), { content: "x", delay_minutes: 5 })).toBe(
        "none",
      );
    }
  });
});

it("sends an explicit TikTok title only with photos", () => {
  const tiktok = account(1, "tiktok");
  const settings = meta({ title: "Summer photos" });

  expect(metadataForAccount(tiktok, settings, [{ type: "image" }])).toHaveProperty(
    "title",
    "Summer photos",
  );
  expect(metadataForAccount(tiktok, settings, [{ type: "video" }])).not.toHaveProperty("title");
  expect(metadataForAccount(tiktok, meta(), [{ type: "image" }])).not.toHaveProperty("title");
});

it("sends a LinkedIn title only with a PDF", () => {
  const linkedin = account(1, "linkedin");
  const settings = meta({ title: "Hiring in 2027" });

  expect(metadataForAccount(linkedin, settings, [{ type: "document" }])).toEqual({
    title: "Hiring in 2027",
  });
  expect(metadataForAccount(linkedin, settings, [{ type: "image" }])).toEqual({});
  expect(metadataForAccount(linkedin, settings)).toEqual({});
});
