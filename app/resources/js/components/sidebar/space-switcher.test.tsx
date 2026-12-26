// @vitest-environment jsdom

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SidebarProvider } from "@zilfu/design/sidebar";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import type { Space } from "@/shared/types";
import { resetInertia, router, setPageProps } from "@/test/inertia";
import { groupSpacesByOrganization, SpaceSwitcher } from "./space-switcher";

vi.mock("@inertiajs/react", async () => {
  return await import("@/test/inertia");
});

// jsdom ships no matchMedia, and SidebarProvider's useIsMobile reaches for it.
beforeAll(() => {
  vi.stubGlobal("matchMedia", (query: string) => {
    return {
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    };
  });
});

afterEach(() => {
  resetInertia();
  document.cookie = "space_id=; path=/; max-age=0";
});

const atlasSpaces: Space[] = [
  {
    id: 1,
    name: "Atlas Coffee",
    is_owner: true,
    role: "owner",
    permissions: [],
    organization_id: 7,
    organization_name: "Atlas Coffee Roasters",
  },
  {
    id: 2,
    name: "Client Space",
    is_owner: false,
    role: null,
    permissions: [],
    organization_id: 7,
    organization_name: "Atlas Coffee Roasters",
  },
];

function renderSwitcher(
  spaces = atlasSpaces,
  pausedOrganizations: Array<{
    id: number;
    name: string;
    spaces: Array<Pick<Space, "id" | "name">>;
  }> = [],
) {
  setPageProps({
    auth: {
      user: {
        id: 1,
        name: "Ada",
        email: "ada@example.com",
        email_verified_at: null,
        is_admin: false,
      },
      spaces,
      paused_organizations: pausedOrganizations,
    },
    current_space_id: 1,
    organization: {
      id: 7,
      name: "Atlas Coffee Roasters",
      logo_url: null,
      people: [{ id: 1, name: "Ada" }],
      space_count: 2,
    },
  });

  return render(
    <SidebarProvider>
      <SpaceSwitcher />
    </SidebarProvider>,
  );
}

async function openSwitcher() {
  const user = userEvent.setup();

  renderSwitcher();
  await user.click(screen.getByRole("button", { name: /Atlas Coffee/ }));

  return user;
}

it("shows the organization in the selector and preserves keyboard access to switching", async () => {
  const user = userEvent.setup();

  renderSwitcher();

  const trigger = screen.getByRole("button", { name: "Switch workspace: Atlas Coffee" });

  expect(trigger).toHaveAttribute("title", "Atlas Coffee");
  expect(within(trigger).getByText("Atlas Coffee Roasters")).toBeInTheDocument();
  expect(trigger).toHaveAccessibleDescription("Atlas Coffee Roasters");

  await user.tab();
  expect(trigger).toHaveFocus();
  await user.keyboard("{Enter}");

  expect(
    within(await screen.findByRole("menu")).getByText("Atlas Coffee Roasters"),
  ).toBeInTheDocument();
  await user.click(screen.getByRole("menuitem", { name: /Client Space/ }));
  expect(document.cookie).toContain("space_id=2");
  expect(router.reload).toHaveBeenCalled();
});

/** Settings has a row of its own in the sidebar, so a row here only switches. */
it("offers no settings on the rows, even to an owner", async () => {
  await openSwitcher();

  const row = await screen.findByRole("menuitem", { name: /Atlas Coffee/ });

  expect(within(row).queryByRole("button")).not.toBeInTheDocument();
});

it("groups by organization, alphabetical throughout", () => {
  const groups = groupSpacesByOrganization([
    { id: 3, name: "Northwind Labs", organization_id: 9, organization_name: "Northwind Studio" },
    { id: 1, name: "Zeta Coffee", organization_id: 7, organization_name: "Atlas Coffee Roasters" },
    { id: 2, name: "Northwind Brand", organization_id: 9, organization_name: "Northwind Studio" },
    { id: 4, name: "Atlas Coffee", organization_id: 7, organization_name: "Atlas Coffee Roasters" },
  ]);

  // Order never depends on which space is open, so the list sits still.
  expect(
    groups.map((group) => {
      return group.name;
    }),
  ).toEqual(["Atlas Coffee Roasters", "Northwind Studio"]);
  expect(
    groups.map((group) => {
      return group.spaces.map((space) => {
        return space.name;
      });
    }),
  ).toEqual([
    ["Atlas Coffee", "Zeta Coffee"],
    ["Northwind Brand", "Northwind Labs"],
  ]);
});

it("keeps the plain Spaces heading while one organization holds them all", async () => {
  await openSwitcher();

  // A per-organization heading here would only repeat the block above it.
  expect(await screen.findByText("Spaces")).toBeInTheDocument();
});

it("heads the list by organization once the spaces span two", async () => {
  const user = userEvent.setup();

  renderSwitcher([
    ...atlasSpaces,
    {
      id: 3,
      name: "Northwind Brand",
      is_owner: false,
      permissions: [],
      organization_id: 9,
      organization_name: "Northwind Studio",
    },
  ]);
  await user.click(screen.getByRole("button", { name: /Atlas Coffee/ }));

  expect(await screen.findByText("Northwind Studio")).toBeInTheDocument();
  // Replaced by the organization headings rather than stacked above them.
  expect(screen.queryByText("Spaces")).not.toBeInTheDocument();
});

it("shows paused organization workspaces without making them selectable", async () => {
  const user = userEvent.setup();

  renderSwitcher(atlasSpaces, [
    {
      id: 9,
      name: "Dormant Agency",
      spaces: [{ id: 3, name: "Paused Campaign" }],
    },
  ]);

  await user.click(screen.getByRole("button", { name: /Atlas Coffee/ }));

  expect(await screen.findByText("Paused access")).toBeInTheDocument();
  expect(screen.getByText("Dormant Agency")).toBeInTheDocument();
  const pausedItem = screen.getByText("Paused Campaign").closest('[role="menuitem"]');

  expect(pausedItem).toHaveAttribute("aria-disabled", "true");
  expect(screen.getByText(/Access returns automatically/)).toBeInTheDocument();
  expect(router.reload).not.toHaveBeenCalled();
});
