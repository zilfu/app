// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { resetInertia, router } from "@/test/inertia";
import type { ApprovalLinkState } from "../types";
import { ApprovalLinkButton } from "./approval-link-button";

vi.mock("@inertiajs/react", async () => {
  return await import("@/test/inertia");
});

async function open(state: Partial<ApprovalLinkState> = {}) {
  render(
    <ApprovalLinkButton
      spaceId={3}
      state={{ available: true, can_upgrade: true, url: null, ...state }}
    />,
  );

  const user = userEvent.setup();

  await user.click(screen.getByRole("button", { name: "Approval link" }));

  return user;
}

beforeEach(resetInertia);

it("creates a link", async () => {
  const user = await open();

  await user.click(screen.getByRole("button", { name: "Create link" }));

  expect(router.post).toHaveBeenCalledWith("/spaces/3/approval-link", {}, expect.anything());
});

it("shows the link, and turns it off", async () => {
  const user = await open({ url: "https://zilfu.test/approve/secret" });

  expect(screen.getByLabelText("Approval link", { selector: "input" })).toHaveValue(
    "https://zilfu.test/approve/secret",
  );
  await user.click(screen.getByRole("button", { name: "Turn off link" }));

  expect(router.delete).toHaveBeenCalledWith("/spaces/3/approval-link", expect.anything());
});

it("offers an upgrade to the owner", async () => {
  await open({ available: false });
  expect(screen.queryByRole("button", { name: "Create link" })).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Upgrade" })).toBeInTheDocument();
});

it("tells a manager to ask the owner", async () => {
  await open({ available: false, can_upgrade: false });
  expect(screen.queryByRole("link", { name: "Upgrade" })).not.toBeInTheDocument();
  expect(screen.getByText(/Ask the workspace owner/)).toBeInTheDocument();
});
