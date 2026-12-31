import { describe, expect, it } from "vitest";
import {
  detectDateOrder,
  localeDateOrder,
  looksLikeDate,
  looksLikeTime,
  parseDate,
} from "./csv-dates";

function iso(value: string, order: "dmy" | "mdy" = "dmy", zone = "Europe/Rome"): string {
  const parsed = parseDate(value, order, zone);

  return parsed.ok ? new Date(parsed.ms).toISOString() : parsed.reason;
}

describe("parseDate", () => {
  it.each([
    ["2027-01-04 09:30"],
    ["2027-01-04T09:30:00"],
    ["2027/1/4 9:30"],
    ["04/01/2027 09:30"],
    ["04.01.27, 09:30"],
    ["4 January 2027 09:30"],
    ["4-Jan-2027 09.30"],
    ["Jan 4, 2027 9:30 AM"],
    ["Mon, January 4th 2027 at 9:30am"],
    ["2027-01-04 09:30 Europe/Rome"],
    ["2027-01-04 08:30 UTC"],
    ["2027-01-04T08:30:00.000Z"],
    ["2027-01-04 10:30 +02:00"],
    ["2027-01-04 10:30 (GMT+2)"],
  ])("reads %s", (value) => {
    expect(iso(value)).toBe("2027-01-04T08:30:00.000Z");
  });

  it("uses the order of the day and the month", () => {
    expect(iso("03/04/2027 12:00", "dmy", "UTC")).toBe("2027-04-03T12:00:00.000Z");
    expect(iso("03/04/2027 12:00", "mdy", "UTC")).toBe("2027-03-04T12:00:00.000Z");
  });

  it("reads midnight and noon", () => {
    expect(iso("2027-01-04 12:00 AM", "dmy", "UTC")).toBe("2027-01-04T00:00:00.000Z");
    expect(iso("2027-01-04 12 pm", "dmy", "UTC")).toBe("2027-01-04T12:00:00.000Z");
  });

  it("follows daylight saving time", () => {
    expect(iso("2027-07-04 09:30")).toBe("2027-07-04T07:30:00.000Z");
  });

  it("asks for the time instead of assuming midnight", () => {
    expect(iso("2027-01-04")).toBe("time");
  });

  it.each([
    ["tomorrow"],
    ["2027-02-30 09:00"],
    ["2027-01-04 25:00"],
    ["13/13/2027 09:00"],
    ["2027-01-04 13:00 PM"],
    // Several places share these names.
    ["2027-01-04 09:30 CST"],
    ["2027-01-04 09"],
    [""],
  ])("refuses %s", (value) => {
    expect(iso(value)).toBe("unreadable");
  });
});

it("finds the order of the day and the month from all dates", () => {
  expect(detectDateOrder(["03/04/2027", "25/04/2027"])).toBe("dmy");
  expect(detectDateOrder(["03/04/2027", "04/25/2027"])).toBe("mdy");
  expect(detectDateOrder(["03/04/2027", "05/06/2027"])).toBeNull();
  expect(detectDateOrder(["2027-04-03 10:00"])).toBe("none");
});

it("falls back to the order of the language", () => {
  expect(localeDateOrder("en-US")).toBe("mdy");
  expect(localeDateOrder("en-GB")).toBe("dmy");
  expect(localeDateOrder("it-IT")).toBe("dmy");
});

it("tells dates and times apart", () => {
  expect(looksLikeDate("04/25/2027 10:00")).toBe(true);
  expect(looksLikeDate("Meet us at 10:00")).toBe(false);
  expect(looksLikeTime("09:30:00")).toBe(true);
  expect(looksLikeTime("9 AM")).toBe(true);
  expect(looksLikeTime("2027-01-04 09:30")).toBe(false);
});
