// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { BackofficeOrganizationAccess } from "../types";
import { OrganizationAccess } from "./organization-access";

vi.mock("@inertiajs/react", async () => {
  return await import("@/test/inertia");
});

afterEach(cleanup);

function entry(
  id: number,
  name: string,
  overrides: Partial<BackofficeOrganizationAccess> = {},
): BackofficeOrganizationAccess {
  return { organization: { id, name }, plan_label: "Pro", suspended: false, ...overrides };
}

it("shows nothing without an organization", () => {
  const { container } = render(<OrganizationAccess access={[]} />);

  expect(container.textContent).toBe("");
});

it("names the plan and links the organization it comes through", () => {
  const { container } = render(<OrganizationAccess access={[entry(7, "Acme")]} />);

  expect(container.textContent).toBe("Pro via Acme");
  expect(screen.getByRole("link", { name: "Acme" }).getAttribute("href")).toBe(
    "/backoffice/organizations/7",
  );
});

it("leads with the first organization and counts the rest", () => {
  const { container } = render(
    <OrganizationAccess
      access={[
        entry(7, "Acme", { plan_label: "Business" }),
        entry(8, "Globex"),
        entry(9, "Initech", { suspended: true }),
      ]}
    />,
  );

  expect(container.textContent).toBe("Business via Acme +1 more");
  expect(screen.getByTitle("Pro via Globex")).toBeTruthy();
});

it("marks a membership that is suspended", () => {
  const { container } = render(
    <OrganizationAccess access={[entry(9, "Initech", { suspended: true })]} />,
  );

  expect(container.textContent).toBe("Initech (suspended)");
});
