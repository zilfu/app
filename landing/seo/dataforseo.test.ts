import { describe, expect, it } from "vitest";
import { itemsOf, toMetrics } from "./dataforseo.ts";

describe("itemsOf", () => {
  it("reads the items of the first task", () => {
    expect(
      itemsOf({
        status_code: 20000,
        status_message: "Ok.",
        tasks: [
          { status_code: 20000, status_message: "Ok.", result: [{ items: [{ keyword: "a" }] }] },
        ],
      }),
    ).toEqual([{ keyword: "a" }]);
  });

  it("surfaces a failed task even when the request itself succeeded", () => {
    expect(() => {
      return itemsOf({
        status_code: 20000,
        status_message: "Ok.",
        tasks: [{ status_code: 40200, status_message: "Payment Required.", result: null }],
      });
    }).toThrow("Payment Required.");
  });
});

describe("toMetrics", () => {
  it("keeps volume, difficulty and intent, and tolerates missing data", () => {
    expect(
      toMetrics({
        keyword: "threads scheduler",
        keyword_info: { search_volume: 320 },
        keyword_properties: { keyword_difficulty: 18 },
        search_intent_info: { main_intent: "commercial" },
      }),
    ).toEqual({ keyword: "threads scheduler", volume: 320, difficulty: 18, intent: "commercial" });
    expect(toMetrics({ keyword: "new search", keyword_info: null })).toEqual({
      keyword: "new search",
      volume: null,
      difficulty: null,
      intent: null,
    });
  });
});
