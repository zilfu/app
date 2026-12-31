// @vitest-environment jsdom

import { render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import type { BackofficeRecentPost } from "../types";
import { PostsList } from "./posts-list";

vi.mock("@inertiajs/react", async () => {
  return await import("@/test/inertia");
});

function post(overrides: Partial<BackofficeRecentPost> = {}): BackofficeRecentPost {
  return {
    id: 1,
    excerpt: "New case study",
    status: 1,
    status_label: "Published",
    created_with: "mcp",
    error: null,
    date: "2026-07-01T14:05:00+00:00",
    author: { id: 9, name: "Test Author" },
    account: null,
    space: { id: 5, name: "Example Coffee" },
    ...overrides,
  };
}

it("shows how each post was created, and its space", () => {
  render(<PostsList posts={[post(), post({ id: 2, created_with: null, space: null })]} />);

  const [, first, second] = screen.getAllByRole("row");

  expect(within(first).getByText("MCP")).toBeInTheDocument();
  expect(within(first).getByRole("link", { name: "Example Coffee" })).toHaveAttribute(
    "href",
    "/backoffice/spaces/5",
  );
  expect(within(second).getByText("Not recorded")).toBeInTheDocument();
  expect(within(second).queryByRole("link")).not.toBeInTheDocument();
});
