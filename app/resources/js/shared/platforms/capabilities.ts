import type { Account, AccountCapability } from "@/shared/types";
import { graphemeCount } from "./grapheme-count";
import { platformNetworkName, type PlatformId } from "./registry";
import { xCharacterCount } from "./x-character-count";

/** The platforms where we can publish a comment after a post. */
export const REPLY_CAPABLE_SOCIALS = [
  "threads",
  "instagram",
  "facebook",
  "linkedin",
  "bluesky",
] as const satisfies readonly PlatformId[];

export function supportsScheduledComment(social: string): boolean {
  return (REPLY_CAPABLE_SOCIALS as readonly string[]).includes(social);
}

/**
 * Determine if the account can publish a comment after a post.
 *
 * Only a known loss counts, because Threads never reports its permissions.
 */
export function accountSupportsScheduledComment(
  account: Pick<Account, "social" | "unavailable_capabilities">,
): boolean {
  if (!supportsScheduledComment(account.social)) {
    return false;
  }

  return !(account.unavailable_capabilities ?? []).includes("first_comment");
}

/** Mirrors App\Enums\AccountCapability::label(). */
export const CAPABILITY_LABELS: Record<AccountCapability, string> = {
  first_comment: "Follow-up comments",
  inbox: "Inbox",
  post_import: "Post import",
};

export function capabilityLabel(capability: AccountCapability): string {
  return CAPABILITY_LABELS[capability] ?? capability;
}

/** Get the names of the platforms that support comments, as a list for a sentence. */
export function replyCapableSocialsSentence(): string {
  const names = REPLY_CAPABLE_SOCIALS.map(platformNetworkName);

  return new Intl.ListFormat("en", { style: "long", type: "conjunction" }).format(names);
}

/** The platforms whose comments show in the inbox. */
export const INBOX_CAPABLE_SOCIALS = [
  "threads",
  "instagram",
  "facebook",
] as const satisfies readonly PlatformId[];

export function supportsInbox(social: string): boolean {
  return (INBOX_CAPABLE_SOCIALS as readonly string[]).includes(social);
}

/** The most characters of a post. Mirrors App\Rules\PlatformContentLength::LIMITS. */
export const CHARACTER_LIMITS: Partial<Record<PlatformId, number>> = {
  threads: 500,
  x: 280,
  instagram: 2200,
  linkedin: 3000,
  tiktok: 2200,
  facebook: 63206,
  pinterest: 500,
  youtube: 5000,
  bluesky: 300,
};

export function characterLimitForSocial(
  social: string,
  media: { type: string }[] = [],
): number | undefined {
  if (social === "tiktok" && media[0]?.type === "image") {
    return 4000;
  }

  return CHARACTER_LIMITS[social as PlatformId];
}

export function characterCountForSocial(value: string, social?: string): number {
  if (social === "x") {
    return xCharacterCount(value);
  }

  return social === "bluesky" ? graphemeCount(value) : value.length;
}

/** The most characters of a comment. Mirrors App\Rules\CommentContentLength::LIMITS. */
export const COMMENT_LIMITS: Partial<Record<PlatformId, number>> = {
  threads: 500,
  instagram: 2200,
  facebook: 8000,
  linkedin: 1250,
  bluesky: 300,
};

/** The lowest limit. */
export const COMMENT_LIMIT_FALLBACK = 500;

export function commentLimitForSocial(social: string): number {
  return COMMENT_LIMITS[social as PlatformId] ?? COMMENT_LIMIT_FALLBACK;
}

/** Get the lowest comment limit of several platforms. */
export function commentLimitAcrossSocials(socials: Iterable<string>): number {
  const limits = [...socials]
    .map((social) => {
      return COMMENT_LIMITS[social as PlatformId];
    })
    .filter((limit): limit is number => {
      return limit !== undefined;
    });

  return limits.length === 0 ? COMMENT_LIMIT_FALLBACK : Math.min(...limits);
}
