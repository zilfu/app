import { CalendarIcon, ClockIcon, FileTextIcon, SendIcon } from "lucide-react";
import { STORY_POST_TYPE, supportsStories } from "@/shared/lib/stories";
import type { Account, MediaType, ScheduledComment } from "@/shared/types";

export const MODE_OPTIONS = [
  { value: "publish", label: "Publish Now", icon: SendIcon },
  { value: "schedule", label: "Schedule", icon: CalendarIcon },
  { value: "slot", label: "Slot", icon: ClockIcon },
  { value: "draft", label: "Draft", icon: FileTextIcon },
] as const;

export type PostMode = (typeof MODE_OPTIONS)[number]["value"];

/** The delay we recommend, in minutes. */
export const RECOMMENDED_COMMENT_DELAY_MINUTES = 45;

export const DEFAULT_COMMENT_DELAY_MINUTES = RECOMMENDED_COMMENT_DELAY_MINUTES;

export const COMMENT_DELAY_OPTIONS = [
  { value: 5, label: "5 minutes after" },
  { value: 15, label: "15 minutes after" },
  { value: 30, label: "30 minutes after" },
  { value: 45, label: "45 minutes after" },
  { value: 60, label: "1 hour after" },
  { value: 120, label: "2 hours after" },
] as const;

/** A comment to publish some time after the post. */
export type CommentDraft = {
  content: string;
  delay_minutes: number;
};

/** Mirrors App\Enums\ScheduledCommentStatus. */
export const SCHEDULED_COMMENT_STATUS = {
  Pending: 0,
  Scheduled: 1,
  Processing: 2,
  Published: 3,
  Error: 4,
  Skipped: 5,
  Cancelled: 6,
} as const;

export const COMMENT_STATUS_LABEL: Record<number, string> = {
  0: "Pending",
  1: "Scheduled",
  2: "Publishing",
  3: "Published",
  4: "Failed",
  5: "Skipped",
  6: "Cancelled",
};

/** Determine if the comment can still be changed. */
export function isScheduledCommentEditable(status: number): boolean {
  return (
    status === SCHEDULED_COMMENT_STATUS.Pending || status === SCHEDULED_COMMENT_STATUS.Scheduled
  );
}

export type PostMetadata = {
  /** "story" for a Story. Posts created through the API may hold any value. */
  post_type: string;
  topic_tag: string;
  privacy_level: string;
  allow_comments: boolean;
  allow_duet: boolean;
  allow_stitch: boolean;
  branded_content: boolean;
  brand_organic: boolean;
  board_id: string;
  title: string;
  link: string;
  privacy_status: string;
  made_for_kids: boolean;
  category_id: string;
  /** The button on a Google Business Profile post, or empty for none. */
  call_to_action: string;
};

export const DEFAULT_METADATA: PostMetadata = {
  post_type: "",
  topic_tag: "",
  privacy_level: "PUBLIC_TO_EVERYONE",
  allow_comments: false,
  allow_duet: false,
  allow_stitch: false,
  branded_content: false,
  brand_organic: false,
  board_id: "",
  title: "",
  link: "",
  // Private is safer, because a public video can't be taken back once it has been seen.
  privacy_status: "private",
  made_for_kids: false,
  category_id: "",
  call_to_action: "",
};

/** The settings of each platform. A missing platform has none. */
const METADATA_KEYS: Record<string, string[]> = {
  instagram: ["post_type"],
  facebook: ["post_type"],
  threads: ["topic_tag"],
  tiktok: [
    "title",
    "privacy_level",
    "allow_comments",
    "allow_duet",
    "allow_stitch",
    "branded_content",
    "brand_organic",
  ],
  linkedin: ["title"],
  pinterest: ["board_id", "title", "link"],
  youtube: ["title", "privacy_status", "made_for_kids", "category_id"],
  google_business: ["call_to_action", "link"],
};

/** The platforms that only give one type of media a title. */
const TITLED_MEDIA: Record<string, MediaType> = {
  linkedin: "document",
  tiktok: "image",
};

/** Get the settings that apply to the account's platform, without the empty ones. */
export function metadataForAccount(
  account: Account,
  meta: PostMetadata,
  media: { type: string }[] = [],
): Record<string, unknown> {
  const allowedKeys = METADATA_KEYS[account.social] ?? [];

  return Object.fromEntries(
    Object.entries(meta)
      .filter(([k]) => {
        return allowedKeys.includes(k);
      })
      .filter(([k]) => {
        const titled = TITLED_MEDIA[account.social];

        return k !== "title" || !titled || media[0]?.type === titled;
      })
      .filter(([, v]) => {
        return v !== "" && v !== null && v !== undefined;
      }),
  );
}

/**
 * Determine if the platform has settings.
 *
 * These are sent even when empty, because the server only clears them that way.
 */
export function ownsMetadata(account: Account): boolean {
  return (METADATA_KEYS[account.social] ?? []).length > 0;
}

/** Determine if the account publishes with these settings as a Story. */
export function publishesStory(account: Account, meta: PostMetadata): boolean {
  return supportsStories(account.social) && meta.post_type === STORY_POST_TYPE;
}

/** Get the settings from a post. */
export function metadataFromPost(raw: Record<string, unknown> | null | undefined): PostMetadata {
  const m = raw ?? {};

  return {
    post_type: (m.post_type as string) ?? "",
    topic_tag: (m.topic_tag as string) ?? "",
    privacy_level: (m.privacy_level as string) ?? "",
    allow_comments: !!(m.allow_comments ?? false),
    allow_duet: !!(m.allow_duet ?? false),
    allow_stitch: !!(m.allow_stitch ?? false),
    branded_content: !!(m.branded_content ?? false),
    brand_organic: !!(m.brand_organic ?? false),
    board_id: (m.board_id as string) ?? "",
    title: (m.title as string) ?? "",
    link: (m.link as string) ?? "",
    /** A post created through the API may have no privacy status, so show the default. */
    privacy_status: (m.privacy_status as string) || DEFAULT_METADATA.privacy_status,
    made_for_kids: !!(m.made_for_kids ?? false),
    category_id: (m.category_id as string) ?? "",
    call_to_action: (m.call_to_action as string) ?? "",
  };
}

/** The text and the settings for one account. */
export type ComposerItem = {
  account: Account;
  content: string;
  metadata: Record<string, unknown>;
};

/** What the composer sends, for both a new post and an update. */
export type ComposerDraft = {
  mode: PostMode;
  /** Undefined for a draft, or to publish right away. */
  at: number | undefined;
  media: { url: string; type: string }[];
  /** Null without a comment. */
  comment: CommentDraft | null;
  items: ComposerItem[];
};

export type ComposerIntent = "create" | "edit";

/**
 * Get the text of the submit button. Without publish rights, it says that the post goes
 * to approval.
 */
export function composerSubmitLabel(
  intent: ComposerIntent,
  mode: PostMode,
  goesToApproval: boolean,
): string {
  if (intent === "create") {
    if (goesToApproval) {
      return "Submit for Approval";
    }

    return mode === "publish"
      ? "Publish Now"
      : mode === "schedule"
        ? "Schedule"
        : mode === "slot"
          ? "Schedule Slot"
          : "Save Draft";
  }

  if (goesToApproval) {
    return "Update & Submit for Approval";
  }

  return mode === "publish"
    ? "Update & Publish"
    : mode === "schedule" || mode === "slot"
      ? "Update Schedule"
      : "Update Draft";
}

export type ScheduledCommentAction = "none" | "create" | "update" | "delete";

/**
 * Get what to do with the comment when the post is saved.
 *
 * One that is being published is left alone.
 */
export function scheduledCommentAction(
  existing: ScheduledComment | null,
  next: CommentDraft | null,
): ScheduledCommentAction {
  if (existing) {
    if (!isScheduledCommentEditable(existing.status)) {
      return "none";
    }

    if (!next) {
      return "delete";
    }

    const changed =
      next.content !== existing.content || next.delay_minutes !== existing.delay_minutes;

    return changed ? "update" : "none";
  }

  return next ? "create" : "none";
}
