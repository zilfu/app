import { describe, expect, it } from "vitest";
import { messageLimitForSocial, replyWindowOpen } from "./messages";

describe("replyWindowOpen", () => {
  const now = new Date("2026-12-15T12:00:00Z");

  it("is open until the window ends", () => {
    expect(replyWindowOpen("2026-12-15T12:00:01Z", now)).toBe(true);
    expect(replyWindowOpen("2026-12-15T11:59:59Z", now)).toBe(false);
  });

  it("is closed when there is no window", () => {
    expect(replyWindowOpen(null, now)).toBe(false);
    expect(replyWindowOpen(undefined, now)).toBe(false);
  });
});

describe("messageLimitForSocial", () => {
  it("mirrors the server limits", () => {
    expect(messageLimitForSocial("instagram")).toBe(1000);
    expect(messageLimitForSocial("facebook")).toBe(2000);
  });
});
