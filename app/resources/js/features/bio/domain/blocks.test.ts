import { expect, it } from "vitest";
import type { BioBlock } from "../types";
import {
  blockSubtitle,
  blockTitle,
  completeUrls,
  contentBlocks,
  EMPTY_CONTENT,
  isComplete,
  socialLinks,
} from "./blocks";

function block(type: BioBlock["type"], content: BioBlock["content"], sort_order = 0): BioBlock {
  return {
    id: sort_order + 1,
    type,
    content,
    sort_order,
    is_visible: true,
    media: [],
  };
}

it.each([
  [block("link", { label: "Shop", url: "https://example.com/shop" }), "Shop"],
  [block("header", { text: "News", size: "h2" }), "News"],
  [block("text", { text: "" }), "Text"],
  [block("image", { alt: "", link_url: null }), "Image"],
  [block("image", { alt: "Menu", link_url: "https://example.com" }), "Menu"],
  [block("embed", { url: "https://youtu.be/abc" }), "youtu.be/abc"],
])("names a block", (value, title) => {
  expect(blockTitle(value)).toBe(title);
});

it("knows what a block still needs", () => {
  expect(isComplete("header", EMPTY_CONTENT.header)).toBe(false);
  expect(isComplete("link", { label: "Shop", url: " " })).toBe(false);
  expect(isComplete("link", { label: "Shop", url: "example.com" })).toBe(true);
  expect(isComplete("image", { path: "a.jpg", alt: "", link_url: null })).toBe(true);
});

it("completes the web addresses of a block", () => {
  expect(completeUrls("link", { label: "Shop", url: "example.com" })).toEqual({
    label: "Shop",
    url: "https://example.com",
  });
  expect(completeUrls("image", { path: "a.jpg", alt: "", link_url: "" }).link_url).toBeNull();
  expect(completeUrls("text", { text: "example.com" })).toEqual({
    text: "example.com",
  });
});

it("keeps the social icons apart from the other blocks", () => {
  const links = [{ platform: "x", url: "https://x.com/lumen", account_id: null }];

  const blocks = [
    block("text", { text: "Second" }, 2),
    block("social_icons", { links }, 0),
    block("link", { label: "First" }, 1),
  ];

  expect(contentBlocks(blocks).map(blockTitle)).toEqual(["First", "Second"]);
  expect(socialLinks(blocks)).toEqual(links);
  expect(socialLinks([])).toEqual([]);
});

it("says where a link leads, and what the other blocks are", () => {
  const embed = { provider: "youtube", src: "", aspect: null, height: null };

  expect(blockSubtitle({ type: "link", content: { url: "https://www.example.com/a/" } })).toBe(
    "example.com/a",
  );
  expect(blockSubtitle({ type: "embed", content: {}, embed })).toBe("YouTube");
  expect(blockSubtitle({ type: "embed", content: {} })).toBe("Embed");
  expect(blockSubtitle({ type: "header", content: { text: "News" } })).toBe("Header");
});
