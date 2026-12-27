import { describe, expect, it } from "vitest";
import { mediaTypeForMime } from "./media-type";

describe("mediaTypeForMime", () => {
  it.each([
    ["image/jpeg", "image"],
    ["video/quicktime", "video"],
    ["application/pdf", "document"],
  ])("reads %s as %s", (mime, type) => {
    expect(mediaTypeForMime(mime)).toBe(type);
  });
});
