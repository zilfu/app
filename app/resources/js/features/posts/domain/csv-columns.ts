import type { PlatformId } from "@/shared/platforms/registry";
import { isEmptyRecord } from "./csv";
import { looksLikeDate, looksLikeTime } from "./csv-dates";

/** The roles that only one column can have. */
export type SingleRole =
  | "text"
  | "date"
  | "time"
  | "account"
  | "network"
  | "link"
  | "title"
  | "comment"
  | "status";

/** What a column holds. A `flag:` column says TRUE for every post of that network. */
export type ColumnRole = SingleRole | "media" | "skip" | `flag:${PlatformId}`;

export type Column = {
  index: number;
  name: string;
  /** The first value, to recognize the column by. */
  example: string;
  role: ColumnRole;
};

export type CsvTable = {
  columns: Column[];
  /** The records without the header, with their row number in a spreadsheet. */
  records: { line: number; cells: string[] }[];
};

export const ROLE_LABEL: Record<SingleRole | "media" | "skip", string> = {
  text: "Text",
  date: "Date and time",
  time: "Time",
  account: "Account",
  network: "Network",
  media: "Images and videos",
  link: "Link",
  title: "Title",
  comment: "First comment",
  status: "Draft or status",
  skip: "Don't import",
};

const NAMES: Partial<Record<SingleRole, string[]>> = {
  text: [
    "content",
    "text",
    "message",
    "post",
    "post text",
    "post content",
    "post message",
    "caption",
    "copy",
    "body",
    "description",
  ],
  account: [
    "account",
    "accounts",
    "account name",
    "social account",
    "social accounts",
    "social profile",
    "social profiles",
    "profile",
    "profiles",
    "profile name",
    "channel",
    "channels",
    "page",
    "username",
    "handle",
    "brand name",
    "brand name optional",
  ],
  network: [
    "network",
    "networks",
    "social network",
    "social networks",
    "platform",
    "platforms",
    "social media",
  ],
  link: ["link", "url", "link url", "article link", "article url", "destination link", "website"],
  title: ["title", "post title", "video title", "pin title", "youtube title", "pinterest title"],
  comment: ["first comment", "first comment text"],
  status: ["draft", "status", "state", "post status", "approval status"],
};

const DATE_NAME =
  /^(?:(?:scheduled?|publish(?:ing)?|post(?:ing)?|send) )?(?:date|time|day|hour|datetime|date (?:and )?time|at|for|on)$|^schedule$/;

const MEDIA_NAME =
  /^(?:media|image|picture|photo|video|attachment)s?(?: (?:link|url|file)s?| and videos)?(?: \d+)?$/;

// Tools often add the kind of account, such as Hootsuite's INSTAGRAMBUSINESS and
// LINKEDINCOMPANY. Nobody can post to a Facebook group from Zilfu.
const NETWORK_WORDS: [RegExp, PlatformId][] = [
  [/\b(?:instagram|ig\b)/, "instagram"],
  [/\b(?:facebook(?! ?group)|fb\b)/, "facebook"],
  [/\b(?:twitter|x\b)/, "x"],
  [/\blinked ?in/, "linkedin"],
  [/\btik ?tok/, "tiktok"],
  [/\b(?:youtube|yt\b)/, "youtube"],
  [/\bpinterest/, "pinterest"],
  [/\bthreads\b/, "threads"],
  [/\b(?:bluesky|bsky\b)/, "bluesky"],
];

/** Get the words of a text in lower case, without punctuation. */
export function words(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Get the network that a text names, or null. */
export function networkFromText(text: string): PlatformId | null {
  const plain = words(text);

  return (
    NETWORK_WORDS.find(([pattern]) => {
      return pattern.test(plain);
    })?.[1] ?? null
  );
}

const FLAG = /^(?:true|false|yes|no|1|0)$/i;

export function isTrue(value: string): boolean {
  return /^(?:true|yes|1)$/i.test(value);
}

const URL_START = /^https?:\/\//i;
const MEDIA_FILE = /\.(?:jpe?g|png|webp|gif|mp4|mov|m4v|pdf)(?:$|[?#])/i;

function mostly(values: string[], test: (value: string) => boolean): boolean {
  return values.length > 0 && values.filter(test).length >= values.length * 0.8;
}

function hasUrls(values: string[]): boolean {
  return (
    values.length === 0 ||
    mostly(values, (value) => {
      return URL_START.test(value);
    })
  );
}

function roleFromName(name: string, values: string[]): ColumnRole {
  const plain = words(name);

  if (DATE_NAME.test(plain)) {
    if (mostly(values, looksLikeTime)) {
      return "time";
    }

    return mostly(values, looksLikeDate) ? "date" : "skip";
  }

  if (MEDIA_NAME.test(plain) && hasUrls(values)) {
    return "media";
  }

  const role = (Object.keys(NAMES) as SingleRole[]).find((key) => {
    return NAMES[key]?.includes(plain);
  });

  if (role) {
    return role === "link" && !hasUrls(values) ? "skip" : role;
  }

  const network = networkFromText(name);

  // Such as "Twitter/X", but not "Instagram post type".
  if (
    network &&
    plain.split(" ").length <= 2 &&
    values.length > 0 &&
    values.every((value) => {
      return FLAG.test(value);
    })
  ) {
    return `flag:${network}`;
  }

  return "skip";
}

function averageLength(values: string[]): number {
  return (
    values.reduce((sum, value) => {
      return sum + value.length;
    }, 0) / Math.max(1, values.length)
  );
}

/** Find the date, the media and the text by their values, where the names didn't help. */
function fillFromValues(columns: Column[], valuesOf: (index: number) => string[]): Column[] {
  const next = columns.map((column) => {
    return { ...column };
  });

  const has = (role: ColumnRole) => {
    return next.some((column) => {
      return column.role === role;
    });
  };

  const unused = () => {
    return next.filter((column) => {
      return column.role === "skip" && valuesOf(column.index).length > 0;
    });
  };

  const assign = (role: ColumnRole, test: (value: string) => boolean) => {
    const column = has(role)
      ? undefined
      : unused().find((candidate) => {
          return mostly(valuesOf(candidate.index), test);
        });

    if (column) {
      column.role = role;
    }
  };

  assign("date", looksLikeDate);
  assign("media", (value) => {
    return URL_START.test(value) && MEDIA_FILE.test(value);
  });

  if (!has("text")) {
    const column = unused()
      .filter((candidate) => {
        const values = valuesOf(candidate.index);

        return !values.some((value) => {
          return URL_START.test(value) || looksLikeDate(value) || FLAG.test(value);
        });
      })
      .toSorted((a, b) => {
        return averageLength(valuesOf(b.index)) - averageLength(valuesOf(a.index));
      })[0];

    if (column) {
      column.role = "text";
    }
  }

  return next;
}

/**
 * Keep the first column of each single role.
 *
 * An export can have several dates, such as when a post was written. The planned one counts.
 */
function withoutRepeats(columns: Column[]): Column[] {
  const taken = new Set<ColumnRole>();

  const planned = columns.find((column) => {
    return column.role === "date" && /^schedul/i.test(column.name);
  });

  return columns.map((column) => {
    if (column.role === "skip" || column.role === "media") {
      return column;
    }

    if (taken.has(column.role) || (column.role === "date" && planned && column !== planned)) {
      return { ...column, role: "skip" };
    }

    taken.add(column.role);

    return column;
  });
}

/**
 * Find what every column holds.
 *
 * Some templates, such as Hootsuite's bulk upload, have no header. Their first record
 * already holds a date.
 */
export function readTable(records: string[][]): CsvTable {
  const first = records.findIndex((record) => {
    return !isEmptyRecord(record);
  });

  if (first === -1) {
    return { columns: [], records: [] };
  }

  const hasHeader = !records[first].some((cell) => {
    return looksLikeDate(cell) || URL_START.test(cell);
  });

  const body = records
    .map((cells, index) => {
      return { line: index + 1, cells };
    })
    .slice(hasHeader ? first + 1 : first)
    .filter(({ cells }) => {
      return !isEmptyRecord(cells);
    });

  const width = Math.max(
    records[first].length,
    ...body.map(({ cells }) => {
      return cells.length;
    }),
  );

  const valuesOf = (index: number) => {
    return body.flatMap(({ cells }) => {
      return cells[index] ? [cells[index]] : [];
    });
  };

  const columns = Array.from({ length: width }, (_, index): Column => {
    const values = valuesOf(index);
    const name = hasHeader ? (records[first][index] ?? "") : "";

    return {
      index,
      name: name || `Column ${index + 1}`,
      example: values[0] ?? "",
      role: name ? roleFromName(name, values) : "skip",
    };
  });

  return {
    columns: withoutRepeats(fillFromValues(withoutRepeats(columns), valuesOf)),
    records: body,
  };
}

/** Change the role of a column. The column that had a single role loses it. */
export function assignRole(columns: Column[], index: number, role: ColumnRole): Column[] {
  return columns.map((column) => {
    if (column.index === index) {
      return { ...column, role };
    }

    return column.role === role && role !== "media" && role !== "skip"
      ? { ...column, role: "skip" }
      : column;
  });
}

/** Get the position of a role's column, or -1. */
export function columnOf(columns: Column[], role: ColumnRole): number {
  return (
    columns.find((column) => {
      return column.role === role;
    })?.index ?? -1
  );
}
