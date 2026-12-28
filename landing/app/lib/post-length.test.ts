import { describe, expect, it } from "vitest";
import { xLength } from "~/lib/post-length";

describe("xLength", () => {
  it("counts letters once and most emoji twice", () => {
    expect(xLength("coffee")).toBe(6);
    expect(xLength("coffee 🏺")).toBe(9);
  });

  it("counts every link as 23 characters", () => {
    expect(xLength("read https://example.com/a/very/long/path/that/goes/on")).toBe(28);
  });
});
