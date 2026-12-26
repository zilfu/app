import { describe, expect, it } from "vitest";
import { cleanAddress, isAddress, suggestAddress } from "./address";

describe("isAddress", () => {
  it.each(["lumen", "lumen-coffee", "24", "a".repeat(100)])("accepts %s", (value) => {
    expect(isAddress(value)).toBe(true);
  });

  it.each(["", "a", "-lumen", "lumen-", "Lumen", "lumen coffee", "a".repeat(101)])(
    "rejects '%s'",
    (value) => {
      expect(isAddress(value)).toBe(false);
    },
  );
});

it("drops what an address can't contain", () => {
  expect(cleanAddress("Lumen Coffee!-")).toBe("lumencoffee-");
});

describe("suggestAddress", () => {
  it.each([
    ["Lumen Coffee", "lumen-coffee"],
    ["  Café & Bar  ", "cafe-bar"],
    ["日本", ""],
  ])("turns '%s' into '%s'", (name, address) => {
    expect(suggestAddress(name)).toBe(address);
  });

  it("never ends in a hyphen when it is cut", () => {
    expect(suggestAddress(`${"a".repeat(99)} b`)).toBe("a".repeat(99));
  });
});
