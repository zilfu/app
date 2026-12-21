// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import {
  BuildingIcon,
  FileTextIcon,
  MessagesSquareIcon,
  TriangleAlertIcon,
  WebhookIcon,
} from "lucide-react";
import { afterEach, expect, it, vi } from "vitest";
import { resetInertia, setPageUrl } from "@/test/inertia";
import type { NavGroup } from "./nav-main";
import { NavMain } from "./nav-main";

vi.mock("@inertiajs/react", async () => {
  return await import("@/test/inertia");
});

afterEach(() => {
  return resetInertia();
});

function renderNav(groups: NavGroup[]) {
  return render(<NavMain groups={groups} />);
}

/** The action goes somewhere the row does not, so it is a link of its own —
 * and the row keeps its plain name rather than absorbing the warning. */
it("gives an item's action its own link and name", () => {
  renderNav([
    {
      items: [
        {
          title: "Posts",
          url: "/posts",
          icon: FileTextIcon,
          action: {
            url: "/posts?tab=errors&view=table",
            icon: TriangleAlertIcon,
            label: "Review posts that failed to publish",
          },
        },
      ],
    },
  ]);

  expect(screen.getByRole("link", { name: "Posts" })).toHaveAttribute("href", "/posts");
  expect(screen.getByRole("link", { name: "Review posts that failed to publish" })).toHaveAttribute(
    "href",
    "/posts?tab=errors&view=table",
  );
});

it("leaves an item with no action as a single plainly named link", () => {
  renderNav([{ items: [{ title: "Posts", url: "/posts", icon: FileTextIcon }] }]);

  expect(screen.getAllByRole("link")).toHaveLength(1);
  expect(screen.getByRole("link", { name: "Posts" })).toHaveAttribute("href", "/posts");
});

it("shows a count as a badge and says what it counts in the link's name", () => {
  renderNav([
    {
      items: [
        {
          title: "Inbox",
          url: "/inbox",
          icon: MessagesSquareIcon,
          count: 7,
          countNoun: "waiting on a reply",
        },
      ],
    },
  ]);

  expect(screen.getByRole("link", { name: "Inbox — 7 waiting on a reply" })).toBeInTheDocument();
  expect(screen.getByText("7")).toHaveAttribute("data-slot", "nav-badge");
});

/** Zero is not news — an empty inbox should look like every other quiet row. */
it("renders no badge at zero", () => {
  renderNav([
    {
      items: [
        {
          title: "Inbox",
          url: "/inbox",
          icon: MessagesSquareIcon,
          count: 0,
          countNoun: "waiting on a reply",
        },
      ],
    },
  ]);

  expect(screen.getByRole("link", { name: "Inbox" })).toBeInTheDocument();
  expect(screen.queryByText("0")).not.toBeInTheDocument();
});

/** Past a hundred the exact figure stops meaning anything, and a four-glyph
 * badge starts shoving the title around. */
it("caps the badge at 99+", () => {
  renderNav([
    {
      items: [
        {
          title: "Inbox",
          url: "/inbox",
          icon: MessagesSquareIcon,
          count: 214,
          countNoun: "waiting on a reply",
        },
      ],
    },
  ]);

  expect(screen.getByText("99+")).toBeInTheDocument();
  // The exact number still reaches assistive tech, where nothing is truncated.
  expect(screen.getByRole("link", { name: "Inbox — 214 waiting on a reply" })).toBeInTheDocument();
});

it("lists every group's items as one menu", () => {
  renderNav([
    { items: [{ title: "Posts", url: "/posts", icon: FileTextIcon }] },
    { items: [] },
    { items: [{ title: "Webhooks", url: "/webhooks", icon: WebhookIcon }] },
  ]);

  expect(
    screen.getAllByRole("link").map((link) => {
      return link.textContent;
    }),
  ).toEqual(["Posts", "Webhooks"]);
});

/** Drilling into a record is still being on that record's page — the row you
 * followed has to stay lit, or the section loses its place. */
it("keeps a matchPrefix row active on the pages nested under it", () => {
  setPageUrl("/backoffice/organizations/12");
  renderNav([
    {
      items: [
        {
          title: "Organizations",
          url: "/backoffice/organizations",
          icon: BuildingIcon,
          matchPrefix: true,
        },
        { title: "Posts", url: "/backoffice/posts", icon: FileTextIcon },
      ],
    },
  ]);

  expect(screen.getByRole("link", { name: "Organizations" })).toHaveAttribute(
    "data-active",
    "true",
  );
  expect(screen.getByRole("link", { name: "Posts" })).toHaveAttribute("data-active", "false");
});

/** The prefix stops at a path boundary — a sibling whose name merely starts the
 * same way is a different page, not a child. */
it("does not let a matchPrefix row claim a sibling with a longer name", () => {
  setPageUrl("/backoffice/organizations-archive");
  renderNav([
    {
      items: [
        {
          title: "Organizations",
          url: "/backoffice/organizations",
          icon: BuildingIcon,
          matchPrefix: true,
        },
      ],
    },
  ]);

  expect(screen.getByRole("link", { name: "Organizations" })).toHaveAttribute(
    "data-active",
    "false",
  );
});

/** A row can own detail pages reached from its list that live under another URL
 * — backoffice organizations and spaces, opened from a user. */
it("lights a row on the extra trees it claims, at a path boundary", () => {
  const nav = [
    {
      items: [
        {
          title: "Users",
          url: "/backoffice/users",
          icon: BuildingIcon,
          matchPrefix: true,
          alsoActiveUnder: ["/backoffice/organizations"],
        },
      ],
    },
  ];

  setPageUrl("/backoffice/organizations/12");
  const { unmount } = renderNav(nav);

  expect(screen.getByRole("link", { name: "Users" })).toHaveAttribute("data-active", "true");
  unmount();

  setPageUrl("/backoffice/organizations-archive");
  renderNav(nav);
  expect(screen.getByRole("link", { name: "Users" })).toHaveAttribute("data-active", "false");
});

/** Without the flag a row owns its own URL and nothing below it. */
it("keeps a plain row inactive on the pages nested under it", () => {
  setPageUrl("/posts/4");
  renderNav([{ items: [{ title: "Posts", url: "/posts", icon: FileTextIcon }] }]);

  expect(screen.getByRole("link", { name: "Posts" })).toHaveAttribute("data-active", "false");
});
