import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Testing Library can't register this itself without Vitest's globals.
afterEach(() => {
  cleanup();
});

// jsdom has no ResizeObserver, which Radix needs.
const globals = globalThis as Record<string, unknown>;

if (typeof window !== "undefined" && globals.ResizeObserver === undefined) {
  globals.ResizeObserver = class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  };
}

// jsdom has no scrollIntoView(), which cmdk calls.
if (typeof window !== "undefined" && typeof Element.prototype.scrollIntoView !== "function") {
  Element.prototype.scrollIntoView = () => {};
}
