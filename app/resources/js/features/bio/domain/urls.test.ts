import { expect, it } from "vitest";
import { displayUrl, socialUrl, withScheme } from "./urls";

it.each([
  ["example.com", "https://example.com"],
  [" http://example.com ", "http://example.com"],
  ["HTTPS://example.com", "HTTPS://example.com"],
  ["", ""],
])("completes '%s'", (raw, url) => {
  expect(withScheme(raw)).toBe(url);
});

it("links an email address to the mail app", () => {
  expect(socialUrl("email", "hello@example.com")).toBe("mailto:hello@example.com");
  expect(socialUrl("email", "mailto:hello@example.com")).toBe("mailto:hello@example.com");
  expect(socialUrl("website", "example.com")).toBe("https://example.com");
});

it.each([
  ["https://www.example.com/", "example.com"],
  ["http://example.com/shop", "example.com/shop"],
  ["mailto:hello@example.com", "hello@example.com"],
])("shows '%s' without its scheme", (url, text) => {
  expect(displayUrl(url)).toBe(text);
});
