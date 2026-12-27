import type {
  AccountResource,
  GetSpacesBySpacePostsData,
  PostResource,
  PostStatus,
  StorePostRequest,
} from "@zilfu/sdk";
import { defineCommand } from "citty";
import { mediaTypeForUrl } from "../mime";
import { print } from "../output";
import {
  clientFor,
  globalArgs,
  guard,
  toDate,
  toEpochMs,
  toId,
  toList,
  toOptionalBool,
  toSpaceId,
  wantsJson,
} from "./_shared";

type Args = Record<string, unknown>;

const STATUS_LABELS: Record<number, string> = {
  0: "scheduled",
  1: "published",
  2: "error",
  3: "draft",
  4: "processing",
  5: "pending_approval",
};

/** The most characters of a post. Mirrors PlatformContentLength. */
const CONTENT_LIMITS: Record<string, number> = {
  threads: 500,
  x: 280,
  instagram: 2200,
  linkedin: 3000,
  tiktok: 2200,
  facebook: 63206,
  pinterest: 500,
};

/** The most characters of a comment. Mirrors CommentContentLength. */
const COMMENT_LIMITS: Record<string, number> = {
  threads: 500,
  instagram: 2200,
  facebook: 8000,
  linkedin: 1250,
  bluesky: 300,
};

const COMMENT_FALLBACK_LIMIT = 500;

/** The platforms where a comment can follow the post. */
const REPLY_CAPABLE = new Set(["threads", "instagram", "facebook", "linkedin", "bluesky"]);

/** The platforms that refuse a post without media. */
const MEDIA_REQUIRED = new Set(["instagram", "tiktok", "pinterest"]);

/** The post type that publishes a Story, and the platforms that have them. */
const STORY = "story";
const STORY_CAPABLE = new Set(["instagram", "facebook"]);

const PRIVACY_LEVELS = [
  "PUBLIC_TO_EVERYONE",
  "MUTUAL_FOLLOW_FRIENDS",
  "FOLLOWER_OF_CREATOR",
  "SELF_ONLY",
] as const;

/** 7 days, as in the API. */
const MAX_COMMENT_DELAY = 10080;
/** The most characters of a Pinterest title. */
const PIN_TITLE_MAX = 100;
/** The API would silently use this for anything larger. */
const MAX_PER_PAGE = 200;

function statusLabel(status: number): string {
  return STATUS_LABELS[status] ?? String(status);
}

/** Count characters as the API does, where an emoji counts once. */
function charCount(value: string): number {
  return [...value].length;
}

function readString(value: unknown): string | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  const raw = String(value);

  return raw.length > 0 ? raw : undefined;
}

function readUrl(value: unknown, flag: string): string | undefined {
  const raw = readString(value);

  if (raw !== undefined && !/^https?:\/\//i.test(raw)) {
    throw new Error(`--${flag} must be an http(s) URL: ${raw}`);
  }

  return raw;
}

function camelize(name: string): string {
  return name.replace(/-([a-z])/g, (_, letter: string) => {
    return letter.toUpperCase();
  });
}

/**
 * Get every value of a repeated flag from the raw arguments, because citty only keeps the
 * last one.
 */
function repeatedValues(args: Args, rawArgs: string[], name: string): string[] {
  const names = new Set([name, camelize(name)]);
  const values: string[] = [];

  for (let index = 0; index < rawArgs.length; index += 1) {
    const token = rawArgs[index]!;

    if (token === "--") {
      break;
    }

    if (!token.startsWith("--")) {
      continue;
    }

    const separator = token.indexOf("=");
    const flag = separator === -1 ? token.slice(2) : token.slice(2, separator);

    if (!names.has(flag)) {
      continue;
    }

    if (separator !== -1) {
      values.push(token.slice(separator + 1));
      continue;
    }

    const next = rawArgs[index + 1];

    if (next !== undefined && !next.startsWith("--")) {
      values.push(next);
      index += 1;
    }
  }

  return values.length > 1
    ? values.filter((value) => {
        return value.length > 0;
      })
    : toList(args[name]);
}

/** Split `<key>=<value>` flags at the first `=`, because the value may contain others. */
function parsePairs(entries: string[], flag: string, example: string): Array<[string, string]> {
  return entries.map((entry) => {
    const separator = entry.indexOf("=");

    if (separator <= 0) {
      throw new Error(
        `Invalid --${flag} value: ${entry}\n` +
          `Use --${flag} <key>=<value>, for example ${example}`,
      );
    }

    return [entry.slice(0, separator), entry.slice(separator + 1)];
  });
}

/** Get the number of a `--status` name, because the API only accepts numbers. */
function toStatus(value: string): PostStatus {
  const raw = value.trim().toLowerCase().replace(/-/g, "_");

  const match = Object.entries(STATUS_LABELS).find(([number, label]) => {
    return label === raw || number === raw;
  });

  if (!match) {
    throw new Error(
      `Invalid --status value: ${value}\n` +
        `Use one of: ${Object.entries(STATUS_LABELS)
          .map(([number, label]) => {
            return `${label} (${number})`;
          })
          .join(", ")}.`,
    );
  }

  return Number(match[0]) as PostStatus;
}

type ListQuery = NonNullable<GetSpacesBySpacePostsData["query"]>;

/** `page` works, but is missing from the API contract. */
type ListQueryWithPage = ListQuery & { page?: number };

/** Parse a whole number. */
function toCount(value: unknown, flag: string, max?: number): number {
  const count = Number(value);

  if (!Number.isInteger(count) || count < 1 || (max !== undefined && count > max)) {
    throw new Error(
      `Invalid --${flag} value: ${String(value)}\n` +
        `Pass a whole number ${max === undefined ? "of 1 or more" : `between 1 and ${max}`}.`,
    );
  }

  return count;
}

const list = defineCommand({
  meta: { name: "list", description: "List posts in a space" },
  args: {
    ...globalArgs,
    space: { type: "string", required: true, description: "The space id" },
    status: {
      type: "string",
      description:
        "Filter by status — name or number (scheduled, published, error, draft, processing, pending_approval). Repeat to match any of several",
    },
    account: {
      type: "string",
      description: "Filter by account id (repeat to match any of several)",
    },
    from: {
      type: "string",
      description: "Only posts scheduled or published on/after this date",
    },
    to: {
      type: "string",
      description: "Only posts scheduled or published on/before this date",
    },
    "per-page": {
      type: "string",
      description: `Results per page, 1-${MAX_PER_PAGE} (default 15)`,
    },
    page: {
      type: "string",
      description: "Page of results to fetch (default 1)",
    },
  },
  run: ({ args, rawArgs }) => {
    return guard(async () => {
      const space = toSpaceId(args["space"]);

      const statuses = repeatedValues(args, rawArgs, "status").map(toStatus);

      const accountIds = repeatedValues(args, rawArgs, "account").map((id) => {
        return toId(id, "account");
      });

      const query: ListQueryWithPage = {};

      // The API combines `status` and `statuses[]`, so only send one of them. The same
      // applies to the accounts.
      if (statuses.length === 1) {
        query.status = statuses[0];
      } else if (statuses.length > 1) {
        query["statuses[]"] = statuses;
      }

      if (accountIds.length === 1) {
        query.account_id = accountIds[0];
      } else if (accountIds.length > 1) {
        query["account_ids[]"] = accountIds;
      }

      if (args["from"] !== undefined) {
        query.from = toDate(args["from"], "from");
      }

      if (args["to"] !== undefined) {
        query.to = toDate(args["to"], "to");
      }

      if (args["per-page"] !== undefined) {
        query.per_page = toCount(args["per-page"], "per-page", MAX_PER_PAGE);
      }

      if (args["page"] !== undefined) {
        query.page = toCount(args["page"], "page");
      }

      const api = clientFor(args);
      const res = await api.posts.list({ path: { space }, query });
      const posts: PostResource[] = res.data?.data ?? [];

      if (wantsJson(args)) {
        // Include `meta`, which tells if there are more pages.
        print(res.data ?? { data: [] }, { json: true });

        return;
      }

      const rows = posts.map((post) => {
        return {
          id: post.id,
          account_id: post.account_id,
          status: statusLabel(post.status),
          scheduled_at: post.scheduled_at,
          published_at: post.published_at,
        };
      });

      print(rows, {
        columns: ["id", "account_id", "status", "scheduled_at", "published_at"],
      });

      const meta = res.data?.meta;

      if (meta && meta.total > 0) {
        const shown =
          meta.from !== null && meta.to !== null ? `${meta.from}-${meta.to}` : String(posts.length);

        const more =
          meta.current_page < meta.last_page
            ? `. Pass --page ${meta.current_page + 1} for the next page`
            : "";

        process.stdout.write(`Showing ${shown} of ${meta.total}${more}.\n`);
      }
    });
  },
});

type PostItem = StorePostRequest["items"][number];
type PostMedia = NonNullable<NonNullable<PostItem["main"]>["media"]>;
type PostChildren = NonNullable<PostItem["children"]>;
type PostMetadata = NonNullable<PostItem["metadata"]>;

/** The API needs both fields or neither, which the generated type doesn't say. */
interface FirstComment {
  content: string;
  delay_minutes: number;
}

/**
 * Get the platform of each account, which the API requires. This also catches a wrong id
 * early.
 */
async function resolveAccounts(
  api: ReturnType<typeof clientFor>,
  space: number,
  accountIds: number[],
): Promise<Map<number, AccountResource>> {
  const res = await api.accounts.list({ path: { space } });
  const accounts: AccountResource[] = res.data?.data ?? [];

  const accountById = new Map(
    accounts.map((a) => {
      return [a.id, a];
    }),
  );

  for (const accountId of accountIds) {
    if (!accountById.has(accountId)) {
      const known = accounts
        .map((a) => {
          return a.id;
        })
        .join(", ");

      throw new Error(
        `Account ${accountId} is not in space ${space}.\n` +
          (known ? `Accounts in this space: ${known}` : "This space has no connected accounts."),
      );
    }
  }

  // Only a warning, because a draft or a later post may still work.
  const stale = accountIds
    .map((id) => {
      return accountById.get(id)!;
    })
    .filter((a) => {
      return !a.is_active || Boolean(a.disconnected_at);
    });

  if (stale.length > 0) {
    const many = stale.length > 1;

    process.stderr.write(
      `Note: account${many ? "s" : ""} ${stale
        .map((a) => {
          return `${a.id} (${a.social})`;
        })
        .join(
          ", ",
        )} ${many ? "are" : "is"} disconnected; publishing will fail until reconnected.\n`,
    );
  }

  return accountById;
}

/** Parse `--account-text <accountId>=<text>` flags. */
function parseAccountTexts(entries: string[], accountIds: number[]): Map<number, string> {
  const texts = new Map<number, string>();

  for (const [rawId, text] of parsePairs(
    entries,
    "account-text",
    '--account-text 7="Shorter copy for X"',
  )) {
    const accountId = toId(rawId, "account");

    if (!accountIds.includes(accountId)) {
      throw new Error(
        `--account-text targets account ${accountId}, which was not passed with --account.\n` +
          `Accounts in this call: ${accountIds.join(", ")}`,
      );
    }

    if (texts.has(accountId)) {
      throw new Error(`--account-text was given twice for account ${accountId}.`);
    }

    if (text.length === 0) {
      throw new Error(`--account-text for account ${accountId} is empty.`);
    }

    texts.set(accountId, text);
  }

  return texts;
}

/**
 * Parse `--reply-media <n>=<url>` flags, where n is the position of the `--reply`,
 * starting at 1.
 */
function parseReplyMedia(entries: string[], replyCount: number): Map<number, PostMedia> {
  const byReply = new Map<number, PostMedia>();

  for (const [rawIndex, url] of parsePairs(
    entries,
    "reply-media",
    "--reply-media 1=https://…/clip.mp4",
  )) {
    const index = Number(rawIndex);

    if (!Number.isInteger(index) || index < 1 || index > replyCount) {
      throw new Error(
        `--reply-media ${rawIndex}=… does not match a reply.\n` +
          (replyCount === 0
            ? "Pass --reply first — --reply-media attaches media to a reply by its 1-based position."
            : `Use 1-${replyCount}: the position of the --reply this media belongs to.`),
      );
    }

    const media = byReply.get(index) ?? [];

    media.push({ url, type: mediaTypeForUrl(url) });
    byReply.set(index, media);
  }

  return byReply;
}

const BOOLEAN_METADATA = [
  ["allow-comments", "allow_comments"],
  ["allow-duet", "allow_duet"],
  ["allow-stitch", "allow_stitch"],
  ["branded-content", "branded_content"],
  ["brand-organic", "brand_organic"],
] as const;

/**
 * Get the settings of the platforms.
 *
 * Flags that weren't used must be left out, because `false` would turn a setting off.
 */
function buildMetadata(args: Args, rawArgs: string[]): PostMetadata | undefined {
  const metadata: PostMetadata = {};

  const topicTag = readString(args["topic-tag"]);

  if (topicTag !== undefined) {
    metadata.topic_tag = topicTag;
  }

  const postType = readString(args["post-type"]);

  if (postType !== undefined) {
    metadata.post_type = postType;
  }

  const link = readUrl(args["link"], "link");

  if (link !== undefined) {
    metadata.link = link;
  }

  const boardId = readString(args["board-id"]);

  if (boardId !== undefined) {
    metadata.board_id = boardId;
  }

  const title = readString(args["title"]);

  if (title !== undefined) {
    if (charCount(title) > PIN_TITLE_MAX) {
      throw new Error(`--title is ${charCount(title)} characters; the limit is ${PIN_TITLE_MAX}.`);
    }

    metadata.title = title;
  }

  const coverImageUrl = readUrl(args["cover-image-url"], "cover-image-url");

  if (coverImageUrl !== undefined) {
    metadata.cover_image_url = coverImageUrl;
  }

  const privacyLevel = readString(args["privacy-level"]);

  if (privacyLevel !== undefined) {
    const normalised = privacyLevel.trim().toUpperCase().replace(/-/g, "_");

    const match = PRIVACY_LEVELS.find((level) => {
      return level === normalised;
    });

    if (!match) {
      throw new Error(
        `Invalid --privacy-level value: ${privacyLevel}\n` +
          `Use one of: ${PRIVACY_LEVELS.join(", ")}.`,
      );
    }

    metadata.privacy_level = match;
  }

  for (const [flag, key] of BOOLEAN_METADATA) {
    const value = toOptionalBool(args, flag, rawArgs);

    if (value !== undefined) {
      metadata[key] = value;
    }
  }

  return Object.keys(metadata).length > 0 ? metadata : undefined;
}

/** Get the first comment, which needs both a text and a delay. */
function buildComment(args: Args): FirstComment | undefined {
  const content = readString(args["comment"]);
  const rawDelay = args["comment-delay"];

  if (content === undefined) {
    if (rawDelay !== undefined) {
      throw new Error(
        "--comment-delay was passed without --comment. Add --comment <text>, or drop the delay.",
      );
    }

    return undefined;
  }

  if (rawDelay === undefined) {
    throw new Error(
      "--comment needs --comment-delay <minutes>: how long after publishing to post it.\n" +
        `Pass a whole number between 1 and ${MAX_COMMENT_DELAY} (7 days).`,
    );
  }

  const delayMinutes = Number(rawDelay);

  if (!Number.isInteger(delayMinutes) || delayMinutes < 1 || delayMinutes > MAX_COMMENT_DELAY) {
    throw new Error(
      `Invalid --comment-delay value: ${String(rawDelay)}\n` +
        `Pass a whole number of minutes between 1 and ${MAX_COMMENT_DELAY} (7 days).`,
    );
  }

  return { content, delay_minutes: delayMinutes };
}

/**
 * Get the lowest comment limit of the platforms. Mirrors CommentContentLength::across().
 *
 * Platforms without a limit are ignored. The fallback only applies when none has one.
 */
function commentLimitAcross(socials: string[]): number {
  const limits = socials
    .map((social) => {
      return COMMENT_LIMITS[social];
    })
    .filter((limit): limit is number => {
      return limit !== undefined;
    });

  return limits.length > 0 ? Math.min(...limits) : COMMENT_FALLBACK_LIMIT;
}

/** Check the rules that the API only enforces when the post is published. */
function preflight(
  accountId: number,
  social: string,
  content: string,
  children: PostChildren,
  media: PostMedia,
  metadata: PostMetadata | undefined,
): void {
  if (metadata?.post_type === STORY) {
    if (!STORY_CAPABLE.has(social)) {
      throw new Error(
        `Account ${accountId} (${social}) cannot publish a Story; only Instagram and Facebook can.\n` +
          "--post-type applies to every --account, so create its post with a separate command.",
      );
    }

    if (media.length !== 1 || children.length > 0) {
      throw new Error(
        `Account ${accountId} (${social}) publishes a Story, which takes exactly one --media and no --reply.`,
      );
    }

    return;
  }

  const limit = CONTENT_LIMITS[social];

  if (limit !== undefined) {
    const length = charCount(content);

    if (length > limit) {
      throw new Error(
        `Content for account ${accountId} (${social}) is ${length} characters; ${social} allows ${limit}.\n` +
          `Use --account-text ${accountId}=<text> to tailor the copy for this account.`,
      );
    }

    for (const [index, child] of children.entries()) {
      const replyLength = charCount(child.content);

      if (replyLength > limit) {
        throw new Error(
          `Reply ${index + 1} for account ${accountId} (${social}) is ${replyLength} characters; ${social} allows ${limit}.`,
        );
      }
    }
  }

  if (MEDIA_REQUIRED.has(social) && media.length === 0) {
    throw new Error(
      `Account ${accountId} (${social}) cannot publish a text-only post. Attach a file with --media.`,
    );
  }

  if (
    media.length > 1 &&
    media.some((item) => {
      return item.type === "document";
    })
  ) {
    throw new Error(
      `Account ${accountId} (${social}) has a PDF and other files; a PDF must be the only file.\n` +
        "Attach the PDF alone with --media.",
    );
  }

  // LinkedIn only takes several files when they include an image.
  if (
    social === "linkedin" &&
    media.length > 1 &&
    !media.some((item) => {
      return item.type === "image";
    })
  ) {
    throw new Error(
      `Account ${accountId} (linkedin) has ${media.length} media files and no image; LinkedIn only takes several files as a multi-image post.\n` +
        "Attach a single video or PDF with --media, or include at least one image.",
    );
  }

  if (social === "pinterest") {
    if (!metadata?.board_id) {
      throw new Error(
        `Account ${accountId} (pinterest) needs --board-id: the board the pin is created on.`,
      );
    }

    const hasVideo = media.some((item) => {
      return item.type === "video";
    });

    const hasImage = media.some((item) => {
      return item.type === "image";
    });

    if (hasVideo && !hasImage && !metadata.cover_image_url) {
      throw new Error(
        `Account ${accountId} (pinterest) is publishing a video pin, which needs a cover image.\n` +
          "Add an image with --media, or point --cover-image-url at one.",
      );
    }
  }

  if (social === "tiktok") {
    // Without a privacy level, TikTok would publish a post that nobody can see.
    const privacyLevel = metadata?.privacy_level;

    if (!privacyLevel) {
      throw new Error(
        `Account ${accountId} (tiktok) needs --privacy-level; TikTok defaults to SELF_ONLY (visible only to you).\n` +
          `Use one of: ${PRIVACY_LEVELS.join(", ")}.`,
      );
    }

    if (metadata?.branded_content === true && privacyLevel === "SELF_ONLY") {
      throw new Error(
        `Account ${accountId} (tiktok) cannot combine --branded-content with --privacy-level SELF_ONLY; TikTok rejects branded content on a private post.`,
      );
    }
  }
}

const create = defineCommand({
  meta: {
    name: "create",
    description: "Create a post — scheduled, draft, or published now",
  },
  args: {
    ...globalArgs,
    space: { type: "string", required: true, description: "The space id" },
    account: {
      type: "string",
      required: true,
      description: "Account id to post to (repeat for multiple accounts)",
    },
    text: {
      type: "string",
      description:
        "The post content, shared by every account. Optional when every account has --account-text",
    },
    "account-text": {
      type: "string",
      description:
        "Per-account copy as <accountId>=<text>, overriding --text for that account (repeat per account)",
    },
    at: {
      type: "string",
      description: "When to publish — ISO 8601 or epoch ms. Omit to publish immediately",
    },
    draft: { type: "boolean", description: "Save as a draft instead" },
    media: {
      type: "string",
      description: "Media URL to attach (repeat for multiple)",
    },
    reply: {
      type: "string",
      description: "Threaded reply content (repeat for a longer thread)",
    },
    "reply-media": {
      type: "string",
      description:
        "Media for a threaded reply as <n>=<url>, where <n> is the 1-based position of the --reply it belongs to (1 = first --reply). Repeat with the same <n> for several files",
    },
    comment: {
      type: "string",
      description:
        "First comment to post after publishing (threads, instagram, facebook, linkedin and bluesky only). Requires --comment-delay",
    },
    "comment-delay": {
      type: "string",
      description: `Minutes to wait after publishing before posting --comment, 1-${MAX_COMMENT_DELAY} (7 days)`,
    },
    "topic-tag": {
      type: "string",
      description: "Threads: topic tag for the post",
    },
    "board-id": {
      type: "string",
      description: "Pinterest: board the pin is created on (required)",
    },
    title: {
      type: "string",
      description: `Pinterest: pin title. LinkedIn: title shown on a PDF. Max ${PIN_TITLE_MAX} characters`,
    },
    link: {
      type: "string",
      description: "Pinterest: destination URL the pin links to",
    },
    "cover-image-url": {
      type: "string",
      description: "Pinterest: cover image for a video pin, used when --media has no image",
    },
    "privacy-level": {
      type: "string",
      description: `TikTok: who can see the post — ${PRIVACY_LEVELS.join(" | ")} (required for TikTok; TikTok itself defaults to SELF_ONLY)`,
    },
    "allow-comments": {
      type: "boolean",
      description:
        "TikTok: allow comments (--no-allow-comments to disable; unset leaves TikTok's default)",
    },
    "allow-duet": {
      type: "boolean",
      description: "TikTok video: allow duets (--no-allow-duet to disable; ignored on photo posts)",
    },
    "allow-stitch": {
      type: "boolean",
      description:
        "TikTok video: allow stitches (--no-allow-stitch to disable; ignored on photo posts)",
    },
    "branded-content": {
      type: "boolean",
      description:
        "TikTok: mark as branded content (paid partnership); not allowed with --privacy-level SELF_ONLY",
    },
    "brand-organic": {
      type: "boolean",
      description: "TikTok: mark as promoting your own brand",
    },
    "post-type": {
      type: "string",
      description:
        "Pass `story` to publish to Instagram or Facebook as a Story: one --media, no text needed. Any other value is only stored on the post",
    },
  },
  run: ({ args, rawArgs }) => {
    return guard(async () => {
      const space = toSpaceId(args["space"]);

      // A repeated id would publish the same post twice.
      const accountIds = [
        ...new Set(
          repeatedValues(args, rawArgs, "account").map((id) => {
            return toId(id, "account");
          }),
        ),
      ];

      if (accountIds.length === 0) {
        throw new Error("Pass at least one --account.");
      }

      const isDraft = args["draft"] === true;
      const rawAt = args["at"];

      if (isDraft && rawAt !== undefined) {
        throw new Error("--draft and --at are mutually exclusive.");
      }

      const at = rawAt === undefined ? null : toEpochMs(rawAt);

      if (at !== null) {
        // The API accepts a date in the past, or in seconds, but would never publish the
        // post.
        const raw = String(rawAt);

        if (/^\d+$/.test(raw) && at < 1e12) {
          throw new Error(
            `--at ${raw} looks like epoch seconds; the API reads epoch milliseconds, so this would schedule for ${new Date(at).toISOString()}.\n` +
              "Multiply by 1000, or pass an ISO 8601 timestamp like 2026-08-14T18:00:00Z.",
          );
        }

        if (at <= Date.now()) {
          throw new Error(
            `--at ${new Date(at).toISOString()} is in the past; the scheduler never picks up a post whose time has already passed.\n` +
              "Omit --at to publish immediately, or pass a future timestamp.",
          );
        }
      }

      const metadata = buildMetadata(args, rawArgs);
      const isStory = metadata?.post_type === STORY;
      const sharedText = readString(args["text"]);

      const accountTexts = parseAccountTexts(
        repeatedValues(args, rawArgs, "account-text"),
        accountIds,
      );

      // A Story shows no text.
      if (sharedText === undefined && !isStory) {
        const missing = accountIds.filter((id) => {
          return !accountTexts.has(id);
        });

        if (missing.length > 0) {
          throw new Error(
            `No content for account${missing.length > 1 ? "s" : ""} ${missing.join(", ")}.\n` +
              "Pass --text for copy shared by every account, or --account-text <accountId>=<text> for each one.",
          );
        }
      }

      const media = repeatedValues(args, rawArgs, "media").map((url) => {
        return {
          url,
          type: mediaTypeForUrl(url),
        };
      });

      const replies = repeatedValues(args, rawArgs, "reply");

      const replyMedia = parseReplyMedia(
        repeatedValues(args, rawArgs, "reply-media"),
        replies.length,
      );

      const children: PostChildren = replies.map((content, index) => {
        const attached = replyMedia.get(index + 1);

        return attached ? { content, media: attached } : { content };
      });

      const comment = buildComment(args);

      if (isStory && comment) {
        throw new Error("A Story cannot have a follow-up comment. Remove --comment.");
      }

      const api = clientFor(args);
      const accountById = await resolveAccounts(api, space, accountIds);

      const items: PostItem[] = accountIds.map((accountId) => {
        const social = accountById.get(accountId)!.social;
        const content = accountTexts.get(accountId) ?? sharedText ?? "";

        preflight(accountId, social, content, children, media, metadata);

        return {
          account_id: accountId,
          social,
          main: { content, media: media.length > 0 ? media : null },
          ...(children.length > 0 ? { children } : {}),
          ...(metadata ? { metadata } : {}),
        };
      });

      if (comment) {
        const socials = accountIds.map((id) => {
          return accountById.get(id)!.social;
        });

        // The lowest limit applies, because the accounts share one comment.
        const limit = commentLimitAcross(socials);
        const length = charCount(comment.content);

        if (length > limit) {
          throw new Error(
            `--comment is ${length} characters; ${limit} is the cap for this set of accounts (the strictest comment-capable platform in the call wins).`,
          );
        }

        // On stderr, to keep the `--json` output valid.
        const unsupported = [
          ...new Set(
            socials.filter((social) => {
              return !REPLY_CAPABLE.has(social);
            }),
          ),
        ];

        if (unsupported.length > 0) {
          process.stderr.write(
            `Note: ${unsupported.join(", ")} cannot post a scheduled comment; --comment applies to the other accounts only.\n`,
          );
        }
      }

      const res = await api.posts.create({
        path: { space: String(space) },
        body: {
          space_id: space,
          at,
          is_draft: isDraft,
          items,
          ...(comment ? { comment } : {}),
        },
      });

      // The API contract doesn't describe this response, which is the list of new posts.
      const created = (res.data as { data?: PostResource[] } | undefined)?.data ?? [];

      if (wantsJson(args)) {
        print(created, { json: true });

        return;
      }

      const rows = created.map((post) => {
        return {
          id: post.id,
          account_id: post.account_id,
          status: statusLabel(post.status),
          scheduled_at: post.scheduled_at,
        };
      });

      print(rows, {
        columns: ["id", "account_id", "status", "scheduled_at"],
      });
    });
  },
});

const del = defineCommand({
  meta: {
    name: "delete",
    description:
      "Delete a post. The API answers 204 No Content, so --json prints a CLI-made acknowledgement rather than a server payload",
  },
  args: {
    ...globalArgs,
    space: { type: "string", required: true, description: "The space id" },
    post: { type: "string", required: true, description: "The post id" },
  },
  run: ({ args }) => {
    return guard(async () => {
      const space = toSpaceId(args["space"]);
      const post = toId(args["post"], "post");
      const api = clientFor(args);

      await api.posts.delete({ path: { space, post } });

      if (wantsJson(args)) {
        // The API returns nothing here.
        print({ deleted: true, id: post }, { json: true });

        return;
      }

      process.stdout.write(`Deleted post ${post}.\n`);
    });
  },
});

export const posts = defineCommand({
  meta: { name: "posts", description: "Manage posts" },
  subCommands: { list, create, delete: del },
});
