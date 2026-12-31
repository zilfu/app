// @vitest-environment jsdom

import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { TopPosters } from "./top-posters";

it("lists the busiest posters with their platforms and outcomes", () => {
  render(
    <TopPosters
      posters={{
        total: 12,
        top: [
          {
            id: 4,
            name: "Maya Rossi",
            email: "maya@example.com",
            posts: 9,
            published: 7,
            failed: 2,
            socials: ["instagram", "x"],
            sources: [
              { source: "mcp", posts: 6 },
              { source: "web", posts: 3 },
            ],
          },
          {
            id: 8,
            name: null,
            email: null,
            posts: 3,
            published: 3,
            failed: 0,
            socials: ["threads"],
            sources: [{ source: "unknown", posts: 3 }],
          },
        ],
      }}
    />,
  );

  expect(screen.getByText("12")).toBeInTheDocument();
  expect(screen.getByText(/users posting, busiest 2 shown/)).toBeInTheDocument();

  const rows = screen.getAllByRole("row");
  const maya = within(rows[1]);

  expect(maya.getByRole("link", { name: /Maya Rossi/ })).toHaveAttribute(
    "href",
    "/backoffice/users/4",
  );
  expect(maya.getByLabelText("Instagram")).toBeInTheDocument();
  expect(maya.getByText("MCP")).toHaveTextContent("MCP6");
  expect(maya.getByText("Manual")).toHaveTextContent("Manual3");
  expect(maya.getByText("9")).toBeInTheDocument();
  expect(maya.getByText("7")).toBeInTheDocument();
  expect(maya.getByText("2")).toBeInTheDocument();
  expect(within(rows[2]).getByRole("link", { name: "User #8" })).toBeInTheDocument();
});

it("says so when nobody posted", () => {
  render(<TopPosters posters={{ total: 0, top: [] }} />);

  expect(screen.getByText("No one posted in this range.")).toBeInTheDocument();
  expect(screen.queryByText(/busiest/)).not.toBeInTheDocument();
});
