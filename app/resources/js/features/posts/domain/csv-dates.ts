import { DateTime, FixedOffsetZone, IANAZone, type Zone } from "luxon";

/** Whether 03/04 is the 3rd of April or March 4th. */
export type DateOrder = "dmy" | "mdy";

export type ParsedDate =
  | { ok: true; ms: number }
  /** "time" when only the time is missing. */
  | { ok: false; reason: "unreadable" | "time" };

const UNREADABLE: ParsedDate = { ok: false, reason: "unreadable" };

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

const YEAR_FIRST = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?=\D|$)/;
const NUMERIC = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})(?=\D|$)/;
const DAY_NAME = /^(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*\.?,?\s+/i;
const MONTH_FIRST = /^([a-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})(?=\D|$)/i;
const DAY_FIRST = /^(\d{1,2})(?:st|nd|rd|th)?[\s-]+([a-z]{3,9})\.?,?[\s-]+(\d{4})(?=\D|$)/i;

const TIME =
  /^(?:[T,\s-]|at\s)*(\d{1,2})(?:[:.](\d{2}))?(?:[:.](\d{2})(?:\.\d+)?)?\s*([ap]\.?m\.?)?/i;

type Day = { year: number; month: number; day: number };

function monthNumber(name: string): number {
  return MONTHS.indexOf(name.slice(0, 3).toLowerCase()) + 1;
}

/** Split a value into its day and the text after it. */
function readDay(value: string, order: DateOrder): { day: Day; rest: string } | null {
  const text = value.trim().replace(DAY_NAME, "");
  let match = YEAR_FIRST.exec(text);

  if (match) {
    return {
      day: { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) },
      rest: text.slice(match[0].length),
    };
  }

  match = NUMERIC.exec(text);

  if (match) {
    const [first, second] = [Number(match[1]), Number(match[2])];
    const year = Number(match[3]);

    return {
      day: {
        year: year < 100 ? 2000 + year : year,
        month: order === "dmy" ? second : first,
        day: order === "dmy" ? first : second,
      },
      rest: text.slice(match[0].length),
    };
  }

  match = MONTH_FIRST.exec(text);

  if (match) {
    return {
      day: { year: Number(match[3]), month: monthNumber(match[1]), day: Number(match[2]) },
      rest: text.slice(match[0].length),
    };
  }

  match = DAY_FIRST.exec(text);

  if (match) {
    return {
      day: { year: Number(match[3]), month: monthNumber(match[2]), day: Number(match[1]) },
      rest: text.slice(match[0].length),
    };
  }

  return null;
}

/**
 * Get the timezone written after the time, or undefined when it can't be understood.
 *
 * Short names such as EST or CET aren't guessed, because several places share them.
 */
function readZone(text: string, fallback: string): Zone | string | undefined {
  const name = text.trim().replace(/^\((.*)\)$/, "$1");

  if (name === "") {
    return fallback;
  }

  const offset = /^(?:utc|gmt)?\s*([+-]\d{1,2}(?::?\d{2})?)$/i.exec(name);

  if (offset) {
    return FixedOffsetZone.parseSpecifier(
      `UTC${offset[1].replace(/^([+-]\d{1,2}):?(\d{2})$/, "$1:$2")}`,
    );
  }

  if (/^(?:z|utc|gmt)$/i.test(name)) {
    return "UTC";
  }

  return name.includes("/") && IANAZone.isValidZone(name) ? name : undefined;
}

/** Read a date with its time. The timezone only applies when the value has none. */
export function parseDate(value: string, order: DateOrder, zone: string): ParsedDate {
  const found = readDay(value, order);

  if (!found) {
    return UNREADABLE;
  }

  if (!DateTime.fromObject(found.day).isValid) {
    return UNREADABLE;
  }

  if (found.rest.trim() === "") {
    return { ok: false, reason: "time" };
  }

  const time = TIME.exec(found.rest);

  // "9 AM" is a time, but a lone "9" could be anything.
  if (!time || (time[2] === undefined && time[4] === undefined)) {
    return UNREADABLE;
  }

  const half = time[4]?.[0].toLowerCase();
  const written = Number(time[1]);

  if (half && (written < 1 || written > 12)) {
    return UNREADABLE;
  }

  const hour = half ? (written % 12) + (half === "p" ? 12 : 0) : written;
  const timezone = readZone(found.rest.slice(time[0].length), zone);

  if (timezone === undefined) {
    return UNREADABLE;
  }

  const date = DateTime.fromObject(
    { ...found.day, hour, minute: Number(time[2] ?? 0), second: Number(time[3] ?? 0) },
    { zone: timezone },
  );

  return date.isValid ? { ok: true, ms: date.toMillis() } : UNREADABLE;
}

/** Determine if a value starts with a date. */
export function looksLikeDate(value: string): boolean {
  return (["dmy", "mdy"] as const).some((order) => {
    const found = readDay(value, order);

    return found !== null && DateTime.fromObject(found.day).isValid;
  });
}

/** Determine if a value is only a time, such as "09:30" or "9 AM". */
export function looksLikeTime(value: string): boolean {
  return /^\d{1,2}(?:[:.]\d{2}){1,2}(?:\.\d+)?(?:\s*[ap]\.?m\.?)?$|^\d{1,2}\s*[ap]\.?m\.?$/i.test(
    value.trim(),
  );
}

/**
 * Get the order of the day and the month: "none" when no date depends on it, or null when
 * the dates don't settle it.
 */
export function detectDateOrder(values: string[]): DateOrder | "none" | null {
  const numeric = values.flatMap((value) => {
    const match = NUMERIC.exec(value.trim().replace(DAY_NAME, ""));

    return match ? [[Number(match[1]), Number(match[2])]] : [];
  });

  if (numeric.length === 0) {
    return "none";
  }

  const dayFirst = numeric.some(([first]) => {
    return first > 12;
  });

  const monthFirst = numeric.some(([, second]) => {
    return second > 12;
  });

  if (dayFirst === monthFirst) {
    return null;
  }

  return dayFirst ? "dmy" : "mdy";
}

/** Get the order that people with this language use. */
export function localeDateOrder(locale: string): DateOrder {
  return /^en-(us|ph)\b/i.test(locale) || locale === "en" ? "mdy" : "dmy";
}
