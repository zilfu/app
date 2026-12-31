import type { Account, MediaType } from "@/shared/types";
import { type AccountMatches, sourcesOf } from "./csv-accounts";
import { type Column, columnOf, type CsvTable, isTrue } from "./csv-columns";
import { type DateOrder, parseDate } from "./csv-dates";
import {
  type CommentDraft,
  DEFAULT_METADATA,
  metadataForAccount,
  RECOMMENDED_COMMENT_DELAY_MINUTES,
} from "./post-composer";

/** A row as the server takes it, which mirrors a new post. */
export type RowPayload = {
  line: number;
  at: number | null;
  is_draft: boolean;
  items: {
    account_id: number;
    social: string;
    main: { content: string; media: { url: string; type: MediaType }[] };
    metadata?: Record<string, unknown>;
  }[];
  comment: CommentDraft | null;
};

/** A post that can be imported. */
export type ReadyRow = {
  /** The first record of the post. Records that only differ in the account are one post. */
  line: number;
  at: number | null;
  /** Whether it stays a draft, whatever the user chose for the file. */
  isDraft: boolean;
  text: string;
  accounts: Account[];
  mediaCount: number;
  payload: RowPayload;
};

export type RowNote = { line: number; text: string; message: string };

export type BuiltRows = {
  ready: ReadyRow[];
  /** The records that the user can fix. */
  problems: RowNote[];
  /** The records that are left out on purpose, such as published posts. */
  skipped: RowNote[];
  /** The records that no account was chosen for. */
  unmatched: number;
};

export type BuildOptions = {
  table: CsvTable;
  columns: Column[];
  order: DateOrder;
  zone: string;
  accounts: Account[];
  matches: AccountMatches;
  /** The Pinterest board of each account, by its id. */
  boards: Record<string, string>;
  asDrafts: boolean;
  now: number;
};

/** Read what a status column says about a record. */
export function readStatus(value: string): "draft" | "published" | null {
  if (isTrue(value) || /draft|pending|approval|review|reject|not approved/i.test(value)) {
    return "draft";
  }

  return /^(?:published|sent|posted)\b/i.test(value) ? "published" : null;
}

/** Split a cell with several links. A signed link can hold a comma itself. */
export function splitLinks(value: string): string[] {
  return value
    .split(/[\s,;|]+(?=https?:\/\/)/i)
    .map((link) => {
      return link.trim().replace(/[,;|]+$/, "");
    })
    .filter(Boolean);
}

/**
 * Guess the type of a file from its link.
 *
 * The server uses the real type once it has the file, so this only has to pass the first
 * check. A link without a file name may well be a YouTube video.
 */
export function guessMediaType(url: string, social: string): MediaType {
  const path = url.split(/[?#]/)[0].toLowerCase();

  if (/\.(?:mp4|mov|m4v)$/.test(path)) {
    return "video";
  }

  if (path.endsWith(".pdf")) {
    return "document";
  }

  return social === "youtube" && !/\.(?:jpe?g|png|webp|gif)$/.test(path) ? "video" : "image";
}

/** Add the link to the text, unless it is already in there. */
function withLink(text: string, link: string): string {
  return link === "" || text.includes(link) ? text : [text, link].filter(Boolean).join("\n\n");
}

/** YouTube needs a title, and most files have none. */
function titleFromText(text: string): string {
  return text.split("\n")[0].replace(/[<>]/g, "").trim().slice(0, 100);
}

type Entry = {
  line: number;
  at: number | null;
  isDraft: boolean;
  text: string;
  link: string;
  title: string;
  comment: string;
  media: string[];
  accountIds: Set<string>;
};

function toItem(entry: Entry, account: Account, boardId = "") {
  const isPin = account.social === "pinterest";

  const media = entry.media.map((url) => {
    return { url, type: guessMediaType(url, account.social) };
  });

  const metadata = metadataForAccount(
    account,
    {
      ...DEFAULT_METADATA,
      title: entry.title || (account.social === "youtube" ? titleFromText(entry.text) : ""),
      link: isPin ? entry.link : "",
      board_id: isPin ? boardId : "",
    },
    media,
  );

  return {
    account_id: account.id,
    social: account.social,
    main: { content: isPin ? entry.text : withLink(entry.text, entry.link), media },
    ...(Object.keys(metadata).length > 0 && { metadata }),
  };
}

function toReadyRow(entry: Entry, { accounts, boards, asDrafts }: BuildOptions): ReadyRow {
  const targets = accounts.filter((account) => {
    return entry.accountIds.has(String(account.id));
  });

  const isDraft = entry.isDraft || entry.at === null;

  return {
    line: entry.line,
    at: entry.at,
    isDraft,
    text: entry.text,
    accounts: targets,
    mediaCount: entry.media.length,
    payload: {
      line: entry.line,
      at: entry.at,
      is_draft: isDraft || asDrafts,
      items: targets.map((account) => {
        return toItem(entry, account, boards[String(account.id)]);
      }),
      comment: entry.comment
        ? { content: entry.comment, delay_minutes: RECOMMENDED_COMMENT_DELAY_MINUTES }
        : null,
    },
  };
}

/** Turn the records into posts, the next one to go out first. */
export function buildRows(options: BuildOptions): BuiltRows {
  const { table, columns, order, zone, matches, now } = options;
  const entries = new Map<string, Entry>();
  const problems: RowNote[] = [];
  const skipped: RowNote[] = [];
  let unmatched = 0;

  const mediaColumns = columns.filter((column) => {
    return column.role === "media";
  });

  const [text, date, time, link, title, comment, status] = (
    ["text", "date", "time", "link", "title", "comment", "status"] as const
  ).map((role) => {
    return columnOf(columns, role);
  });

  table.records.forEach(({ line, cells }) => {
    const cell = (index: number) => {
      return cells[index] ?? "";
    };

    const refuse = (message: string) => {
      problems.push({ line, text: cell(text), message });
    };

    const skip = (message: string) => {
      skipped.push({ line, text: cell(text), message });
    };

    const state = readStatus(cell(status));

    if (state === "published") {
      skip("Already published.");

      return;
    }

    const when = cell(date);
    let at: number | null = null;

    if (when !== "") {
      const parsed = parseDate(`${when} ${cell(time)}`, order, zone);

      if (!parsed.ok) {
        refuse(
          parsed.reason === "time"
            ? `The date “${when}” has no time.`
            : `Zilfu can't read the date “${`${when} ${cell(time)}`.trim()}”.`,
        );

        return;
      }

      if (parsed.ms <= now) {
        skip("Its time has passed.");

        return;
      }

      at = parsed.ms;
    }

    const accountIds = sourcesOf(cells, columns).flatMap((source) => {
      return matches[source.key] ?? [];
    });

    if (accountIds.length === 0) {
      unmatched++;
      skip("No account is chosen for it.");

      return;
    }

    const media = mediaColumns.flatMap((column) => {
      return splitLinks(cell(column.index));
    });

    const entry: Entry = {
      line,
      at,
      isDraft: state === "draft",
      text: cell(text),
      link: cell(link),
      title: cell(title),
      comment: cell(comment),
      media,
      accountIds: new Set(accountIds),
    };

    // Most tools write one record for each account of a post.
    const key = JSON.stringify([
      at,
      entry.isDraft,
      entry.text,
      entry.link,
      entry.title,
      entry.comment,
      media,
    ]);

    const known = entries.get(key);

    if (known) {
      accountIds.forEach((id) => {
        known.accountIds.add(id);
      });
    } else {
      entries.set(key, entry);
    }
  });

  const ready = [...entries.values()]
    .map((entry) => {
      return toReadyRow(entry, options);
    })
    .toSorted((a, b) => {
      return (a.at ?? Infinity) === (b.at ?? Infinity)
        ? a.line - b.line
        : (a.at ?? Infinity) - (b.at ?? Infinity);
    });

  return { ready, problems, skipped, unmatched };
}
