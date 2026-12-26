import { DateTime } from "luxon";

/** Format a date, such as "Jun 13, 2026". Null shows a dash. */
export function formatDate(iso: string | null | undefined): string {
  return iso ? DateTime.fromISO(iso).toLocaleString(DateTime.DATE_MED) : "—";
}

/** Format a date and time, such as "Jun 13, 2026, 12:00 PM". Null shows a dash. */
export function formatDateTime(iso: string | null | undefined): string {
  return iso ? DateTime.fromISO(iso).toLocaleString(DateTime.DATETIME_MED) : "—";
}

/** Format a short date, such as "Jun 13". */
export function formatShortDate(iso: string): string {
  return DateTime.fromISO(iso).toLocaleString({ month: "short", day: "numeric" });
}

/** Format a date as "Today, 12:00 PM" or "Tomorrow, 9:00 AM" when it is close. */
export function formatCalendarDateTime(iso: string | null | undefined): string {
  if (!iso) {
    return "—";
  }

  const datetime = DateTime.fromISO(iso);
  const days = datetime.startOf("day").diff(DateTime.now().startOf("day"), "days").days;

  // Also true for an invalid date.
  if (days !== 0 && days !== 1) {
    return formatDateTime(iso);
  }

  const day = days === 0 ? "Today" : "Tomorrow";

  return `${day}, ${datetime.toLocaleString(DateTime.TIME_SIMPLE)}`;
}

/** Format a time in UTC, such as "14:05", for lists that are grouped by day in UTC. */
export function formatUtcTime(iso: string): string {
  return DateTime.fromISO(iso, { zone: "utc" }).toFormat("HH:mm");
}

/** Format a short date and time, such as "Jun 13, 12:00 PM". */
export function formatShortDateTime(iso: string): string {
  return DateTime.fromISO(iso).toLocaleString({
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** Format an age, such as "5h ago", or a date after a week. */
export function relativeTime(iso: string | null): string {
  if (!iso) {
    return "";
  }

  const mins = Math.round(-DateTime.fromISO(iso).diffNow().as("minutes"));

  if (mins < 1) {
    return "now";
  }

  if (mins < 60) {
    return `${mins}m ago`;
  }

  const hours = Math.round(mins / 60);

  if (hours < 24) {
    return `${hours}h ago`;
  }

  const days = Math.round(hours / 24);

  if (days < 7) {
    return `${days}d ago`;
  }

  return formatDate(iso);
}
