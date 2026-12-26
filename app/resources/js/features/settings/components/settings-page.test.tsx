// @vitest-environment jsdom

import { render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { OrganizationRole, SpacePermission } from "@/shared/types";
import { resetInertia, setPageProps } from "@/test/inertia";
import { SettingsList } from "./settings-list";
import { SettingsPage } from "./settings-page";

vi.mock("@inertiajs/react", async () => {
  return await import("@/test/inertia");
});

afterEach(resetInertia);

function seed({
  role = "owner",
  permissions = [],
  ...props
}: {
  role?: OrganizationRole | null;
  permissions?: SpacePermission[];
  [prop: string]: unknown;
} = {}) {
  setPageProps({
    auth: {
      user: { id: 1, name: "Ada", email: "ada@example.com" },
      spaces: [{ id: 1, name: "Harbor", is_owner: role === "owner", role, permissions }],
    },
    current_space_id: 1,
    ...props,
  });
}

function renderPage() {
  render(
    <SettingsPage section="api" title="REST API" description="Build on Zilfu.">
      <p>section content</p>
    </SettingsPage>,
  );
}

function sectionNames() {
  return within(screen.getByRole("navigation", { name: "Settings sections" }))
    .getAllByRole("link")
    .map((link) => {
      return link.textContent;
    });
}

it("lists every section beside the open one", () => {
  seed();
  renderPage();

  expect(sectionNames()).toEqual([
    "General",
    "Accounts",
    "Posting times",
    "AI agents",
    "Details",
    "Team",
    "Plan & billing",
    "REST API",
    "Webhooks",
  ]);
  expect(screen.getByRole("link", { name: "REST API" })).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("link", { name: "Accounts" })).not.toHaveAttribute("aria-current");
  expect(screen.getByRole("heading", { name: "REST API", level: 1 })).toBeInTheDocument();
  expect(screen.getByText("section content")).toBeInTheDocument();
});

it("lists only what each role can open", () => {
  seed({ role: "creator", permissions: ["create_posts", "edit_posts"] });
  renderPage();
  expect(sectionNames()).toEqual(["AI agents", "REST API"]);
});

it("keeps the owner's sections from a manager", () => {
  seed({ role: "manager", permissions: ["manage_accounts", "manage_team"] });
  renderPage();
  expect(sectionNames()).toEqual([
    "General",
    "Accounts",
    "Posting times",
    "AI agents",
    "Team",
    "REST API",
    "Webhooks",
  ]);
});

it("keeps the accounts for legacy members with manage_accounts", () => {
  seed({ role: null, permissions: ["manage_accounts"] });
  renderPage();
  expect(sectionNames()).toEqual(["Accounts", "AI agents", "REST API"]);
});

it("has no billing on a self-hosted server", () => {
  seed({ self_hosted: true });
  renderPage();
  expect(sectionNames()).not.toContain("Plan & billing");
});

it("marks the accounts when one needs repairing", () => {
  seed({ account_alerts: { disconnected: ["17"], degraded: [] } });
  renderPage();

  expect(
    screen.getByRole("link", { name: "Accounts — 1 account needs to be reconnected" }),
  ).toHaveAttribute("href", "/settings/accounts");
});

it("says how each section stands in the list on its own page", () => {
  seed({
    account_alerts: { disconnected: ["17", "18"], degraded: [] },
    connected_assistants: ["Claude", "ChatGPT"],
    organization: { id: 1, name: "Studio North", people: [{ id: 1 }, { id: 2 }], space_count: 1 },
    quota: { plan_label: "Business", is_gifted: false },
  });
  render(<SettingsList slot_count={9} webhook_count={0} />);

  expect(sectionNames()).toEqual([
    "GeneralHarbor",
    "Accounts2 to reconnect",
    "Posting times9 a week",
    "AI agents2 connected",
    "DetailsStudio North",
    "Team2 people",
    "Plan & billingBusiness",
    "REST API",
    "Webhooks",
  ]);
});
