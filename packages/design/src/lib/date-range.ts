/** Get today's date in the timezone. */
export function todayIn(timezone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: timezone }).format(new Date());
}

/** Add days to a date. In UTC, so the browser's timezone doesn't matter. */
export function shiftDays(day: string, delta: number): string {
  const date = new Date(`${day}T00:00:00Z`);

  date.setUTCDate(date.getUTCDate() + delta);

  return date.toISOString().slice(0, 10);
}

/** Get the range of the last days, including today. */
export function presetRange(days: number, timezone: string): { from: string; to: string } {
  const to = todayIn(timezone);

  return { from: shiftDays(to, -(days - 1)), to };
}

/** Get the range of the next days, including today. */
export function upcomingRange(days: number, timezone: string): { from: string; to: string } {
  const from = todayIn(timezone);

  return { from, to: shiftDays(from, days - 1) };
}

/** Convert `YYYY-MM-DD` to local midnight, as `react-day-picker` expects. */
export function parseDay(day: string): Date {
  return new Date(`${day}T00:00:00`);
}

/** Get the range from Monday until today. */
export function weekToDate(timezone: string): { from: string; to: string } {
  const to = todayIn(timezone);
  const weekday = new Date(`${to}T00:00:00Z`).getUTCDay();

  return { from: shiftDays(to, -((weekday + 6) % 7)), to };
}

/** Get the range from the first of the month until today. */
export function monthToDate(timezone: string): { from: string; to: string } {
  const to = todayIn(timezone);

  return { from: `${to.slice(0, 7)}-01`, to };
}
