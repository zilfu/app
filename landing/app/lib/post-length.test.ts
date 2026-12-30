import { describe, expect, it } from "vitest";
import { graphemeLength, xLength } from "~/lib/post-length";

describe("xLength", () => {
  it("counts letters once and most emoji twice", () => {
    expect(xLength("coffee")).toBe(6);
    expect(xLength("coffee 🏺")).toBe(9);
  });

  it("counts every link as 23 characters", () => {
    expect(xLength("read https://example.com/a/very/long/path/that/goes/on")).toBe(28);
  });
});

describe("graphemeLength", () => {
  it("counts an emoji made of several parts once", () => {
    expect(graphemeLength("coffee 👨‍👩‍👧")).toBe(8);
    expect(graphemeLength("coffee 👋🏽")).toBe(8);
  });

  it("counts a link as it is written", () => {
    expect(graphemeLength("https://example.com")).toBe(19);
  });
});
