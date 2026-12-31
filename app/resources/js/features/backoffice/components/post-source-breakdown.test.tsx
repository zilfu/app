// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { PostSourceBreakdown } from "./post-source-breakdown";

/** Get the figures below a source's name. */
function figures(label: string): string | null | undefined {
  return screen.getByText(label).closest("div")?.textContent;
}

const sources = [
  { source: "web", posts: 300, users: 40 },
  { source: "api", posts: 0, users: 0 },
  { source: "mcp", posts: 1, users: 1 },
  { source: "unknown", posts: 0, users: 0 },
];

it("shows the posts, share and users of each source", () => {
  render(<PostSourceBreakdown sources={sources} showUsers />);

  expect(figures("Manual")).toBe("Manual300100%40 users");
  expect(figures("MCP")).toBe("MCP1<1%1 user");
  expect(figures("API")).toBe("API00%0 users");
});

it("shows posts without a recorded source only when there are some", () => {
  const { rerender } = render(<PostSourceBreakdown sources={sources} />);

  expect(screen.queryByText("Not recorded")).not.toBeInTheDocument();
  expect(screen.queryByText(/users?$/)).not.toBeInTheDocument();
  rerender(<PostSourceBreakdown sources={[{ source: "unknown", posts: 4, users: 2 }]} />);
  expect(figures("Not recorded")).toBe("Not recorded4100%");
});

it("says so when there are no posts", () => {
  render(<PostSourceBreakdown sources={[]} />);

  expect(screen.getByText("No posts to count.")).toBeInTheDocument();
});
