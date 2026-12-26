import { resolveClient, type ResolveOptions } from "../client";
import { printError } from "../output";

/** The flags that every command accepts. `as const` lets citty infer their types. */
export const globalArgs = {
  token: {
    type: "string",
    description: "API token (overrides ZILFU_TOKEN and stored config)",
  },
  "base-url": {
    type: "string",
    description: "API base URL (overrides ZILFU_BASE_URL and stored config)",
  },
  json: {
    type: "boolean",
    description: "Output raw JSON instead of a table",
  },
} as const;

type Args = Record<string, unknown>;

function readString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

/** Create an SDK client from the command's arguments. */
export function clientFor(args: Args, opts?: ResolveOptions) {
  return resolveClient(
    { token: readString(args["token"]), baseUrl: readString(args["base-url"]) },
    opts,
  );
}

export function wantsJson(args: Args): boolean {
  return args["json"] === true;
}

/** Parse the id of a resource. */
export function toId(value: unknown, label: string): number {
  const id = Number(value);

  if (!Number.isInteger(id) || id <= 0) {
    throw new Error(`Invalid ${label} id: ${String(value)}`);
  }

  return id;
}

/** Parse the id of a space. */
export function toSpaceId(value: unknown): number {
  return toId(value, "space");
}

/** Get the values of a flag as a list, because a flag that is used once isn't an array. */
export function toList(value: unknown): string[] {
  if (value === undefined || value === null) {
    return [];
  }

  const values = Array.isArray(value) ? value : [value];

  return values
    .map((entry) => {
      return String(entry);
    })
    .filter((entry) => {
      return entry.length > 0;
    });
}

/** Parse `--at` into milliseconds, from milliseconds or from a date. */
export function toEpochMs(value: unknown): number {
  const raw = String(value);

  if (/^\d+$/.test(raw)) {
    return Number(raw);
  }

  const parsed = Date.parse(raw);

  if (Number.isNaN(parsed)) {
    throw new Error(
      `Invalid --at value: ${raw}\n` +
        "Pass epoch milliseconds or an ISO 8601 timestamp, e.g. 2026-08-14T18:00:00Z.",
    );
  }

  return parsed;
}

/** Validate a `--from` or `--to` date. The API limits the range itself. */
export function toDate(value: unknown, flag: string): string {
  const raw = String(value);

  if (Number.isNaN(Date.parse(raw))) {
    throw new Error(`Invalid --${flag} value: ${raw}\nPass a date, for example 2026-07-01.`);
  }

  return raw;
}

const DAY_NUMBERS: Record<string, number> = {
  mon: 1,
  tue: 2,
  wed: 3,
  thu: 4,
  fri: 5,
  sat: 6,
  sun: 7,
};

/**
 * Parse `--days` into day numbers, where 1 is Monday. Accepts names or numbers, separated
 * by commas or repeated.
 */
export function toDaysOfWeek(value: unknown): number[] {
  const tokens = toList(value).flatMap((entry) => {
    return entry.split(",");
  });

  const days = new Set<number>();

  for (const token of tokens) {
    const raw = token.trim().toLowerCase();

    if (raw.length === 0) {
      continue;
    }

    const day = /^\d+$/.test(raw) ? Number(raw) : DAY_NUMBERS[raw.slice(0, 3)];

    if (day === undefined || !Number.isInteger(day) || day < 1 || day > 7) {
      throw new Error(
        `Invalid day: ${token.trim()}\n` +
          "Use 1-7 (1 = Monday, 7 = Sunday) or names like mon,wed,fri.",
      );
    }

    days.add(day);
  }

  if (days.size === 0) {
    throw new Error("Pass at least one day via --days.");
  }

  return [...days].toSorted((a, b) => {
    return a - b;
  });
}

/**
 * Get a flag as true, false or undefined.
 *
 * citty sets a missing flag to false, so only the raw arguments tell the two apart.
 */
export function toOptionalBool(args: Args, name: string, rawArgs: string[]): boolean | undefined {
  const mentioned = rawArgs.some((arg) => {
    return arg === `--${name}` || arg === `--no-${name}` || arg.startsWith(`--${name}=`);
  });

  return mentioned ? args[name] === true : undefined;
}

/** Run a command, and print the errors it throws. */
export async function guard(fn: () => Promise<void> | void): Promise<void> {
  try {
    await fn();
  } catch (error) {
    printError(error);
  }
}
