import { expect, it } from "vitest";
import { graphemeCount } from "./grapheme-count";

it("counts a composed emoji as one character", () => {
  expect(graphemeCount("Hi 👨‍👩‍👧 🇪🇺 👍🏽")).toBe(8);
});

it("counts accents that are written as their own character with their letter", () => {
  expect(graphemeCount("cafe\u0301")).toBe(4);
});
