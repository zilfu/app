// @vitest-environment jsdom

import { render, screen, within } from "@testing-library/react";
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

it("names a group's list after its label", () => {
  renderNav([
    { label: "Customers", items: [{ title: "Posts", url: "/posts", icon: FileTextIcon }] },
    { label: "System", items: [{ title: "Webhooks", url: "/webhooks", icon: WebhookIcon }] },
  ]);

  const customers = screen.getByRole("list", { name: "Customers" });

  expect(within(customers).getByRole("link", { name: "Posts" })).toBeInTheDocument();
  expect(within(customers).queryByRole("link", { name: "Webhooks" })).not.toBeInTheDocument();
  expect(screen.getByRole("list", { name: "System" })).toBeInTheDocument();
});

it("leaves out the label of a group with no items", () => {
  renderNav([{ label: "System", items: [] }]);

  expect(screen.queryByText("System")).not.toBeInTheDocument();
});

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

it("keeps a plain row inactive on the pages nested under it", () => {
  setPageUrl("/posts/4");
  renderNav([{ items: [{ title: "Posts", url: "/posts", icon: FileTextIcon }] }]);

  expect(screen.getByRole("link", { name: "Posts" })).toHaveAttribute("data-active", "false");
});
