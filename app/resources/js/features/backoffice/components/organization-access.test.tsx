// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TooltipProvider } from "@zilfu/design/tooltip";
import { afterEach, expect, it } from "vitest";
import type { BackofficeOrganizationAccess } from "../types";
import { OrganizationAccess } from "./organization-access";

afterEach(cleanup);

function entry(
  id: number,
  name: string,
  overrides: Partial<BackofficeOrganizationAccess> = {},
): BackofficeOrganizationAccess {
  return { organization: { id, name }, plan_label: "Pro", suspended: false, ...overrides };
}

function renderAccess(access: BackofficeOrganizationAccess[]) {
  return render(
    <TooltipProvider delayDuration={0}>
      <OrganizationAccess access={access} />
    </TooltipProvider>,
  );
}

it("shows nothing without an organization", () => {
  const { container } = renderAccess([]);

  expect(container.textContent).toBe("");
});

it("counts the organizations beside the plan", () => {
  renderAccess([entry(7, "Acme"), entry(8, "Globex")]);

  expect(screen.getByLabelText("2 organization plans").textContent).toBe("+2");
});

it("lists each organization's plan in the tooltip", async () => {
  renderAccess([
    entry(7, "Acme", { plan_label: "Business" }),
    entry(9, "Initech", { suspended: true }),
  ]);

  await userEvent.hover(screen.getByLabelText("2 organization plans"));

  expect((await screen.findAllByText("Business via Acme")).length).toBeGreaterThan(0);
  expect(screen.getAllByText("Initech (suspended)").length).toBeGreaterThan(0);
});
