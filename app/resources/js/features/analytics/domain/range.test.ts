import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { monthToDate, presetRange, shiftDays, todayIn, upcomingRange, weekToDate } from "./range";

const INSTANT = new Date("2026-07-25T12:00:00Z");

beforeAll(() => {
  vi.useFakeTimers();
  vi.setSystemTime(INSTANT);
});

afterAll(() => {
  vi.useRealTimers();
});

describe("todayIn", () => {
  it("reads today from the space's clock, not the browser's", () => {
    expect(todayIn("Pacific/Kiritimati")).toBe("2026-07-26");
    expect(todayIn("Pacific/Honolulu")).toBe("2026-07-25");
    expect(todayIn("UTC")).toBe("2026-07-25");
  });
});

describe("shiftDays", () => {
  it("walks the calendar, including across month and year ends", () => {
    expect(shiftDays("2026-07-25", -6)).toBe("2026-07-19");
    expect(shiftDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(shiftDays("2026-01-01", -1)).toBe("2025-12-31");
  });
});

describe("presetRange", () => {
  it("ends on the space's today, inclusive of both ends", () => {
    expect(presetRange(7, "Pacific/Honolulu")).toEqual({
      from: "2026-07-19",
      to: "2026-07-25",
    });
  });

  it("never sends a day the space has not reached, nor stops short of one it has", () => {
    expect(presetRange(7, "Pacific/Kiritimati")).toEqual({
      from: "2026-07-20",
      to: "2026-07-26",
    });
  });

  it("spans the longer presets from the same day", () => {
    expect(presetRange(30, "UTC")).toEqual({ from: "2026-06-26", to: "2026-07-25" });
    expect(presetRange(90, "UTC")).toEqual({ from: "2026-04-27", to: "2026-07-25" });
  });
});

describe("upcomingRange", () => {
  it("starts today and includes exactly the requested number of calendar days", () => {
    expect(upcomingRange(7, "UTC")).toEqual({ from: "2026-07-25", to: "2026-07-31" });
    expect(upcomingRange(30, "UTC")).toEqual({ from: "2026-07-25", to: "2026-08-23" });
  });
});

describe("weekToDate", () => {
  it("runs from Monday to the space's today", () => {
    expect(weekToDate("UTC")).toEqual({ from: "2026-07-20", to: "2026-07-25" });
  });

  it("keeps Sunday in the week it closes", () => {
    expect(weekToDate("Pacific/Kiritimati")).toEqual({ from: "2026-07-20", to: "2026-07-26" });
  });
});

describe("monthToDate", () => {
  it("runs from the first of the space's month to its today", () => {
    expect(monthToDate("UTC")).toEqual({ from: "2026-07-01", to: "2026-07-25" });
  });
});
