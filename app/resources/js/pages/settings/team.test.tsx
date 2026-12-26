// @vitest-environment jsdom

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { resetInertia, router, setPageProps, setRouterErrors } from "@/test/inertia";
import TeamSettings from "./team";

vi.mock("@inertiajs/react", async () => {
  return await import("@/test/inertia");
});

const confirm = vi.fn(async () => {
  return true;
});

vi.mock("@/shared/hooks/use-confirmation", () => {
  return {
    useConfirmation: () => {
      return { confirm };
    },
  };
});

type Props = React.ComponentProps<typeof TeamSettings>;

const zoe = {
  id: 7,
  name: "Zoe Park",
  email: "zoe@example.com",
  role: "creator" as const,
  permissions: [],
  space_ids: null,
  joined_at: "2026-12-01T09:00:00Z",
  is_suspended: false,
};

const invitation = {
  id: 3,
  email: "new@example.com",
  role: "approver" as const,
  permissions: [],
  space_ids: [2],
  expires_at: "2027-01-02T09:00:00Z",
  accepted_at: null,
  created_at: "2026-12-26T09:00:00Z",
  is_expired: false,
};

function open(props: Partial<Props> = {}, { wide = true } = {}) {
  vi.stubGlobal("matchMedia", () => {
    return { matches: wide, addEventListener: vi.fn(), removeEventListener: vi.fn() };
  });

  setPageProps({
    auth: {
      user: { id: 1, name: "Ada", email: "ada@example.com" },
      spaces: [{ id: 1, name: "Bakery", is_owner: true, role: "owner", permissions: [] }],
    },
    current_space_id: 1,
    organization: { id: 5, name: "Studio North", people: [], space_count: 2 },
  });

  render(
    <TeamSettings
      spaces={[
        { id: 1, name: "Bakery" },
        { id: 2, name: "Florist" },
      ]}
      is_owner
      can_manage_team
      can_invite_members
      owner={{ id: 1, name: "Ada", email: "ada@example.com" }}
      roles={[
        { value: "creator", label: "Creator", description: "Creates and edits posts." },
        { value: "approver", label: "Approver", description: "Approves posts." },
        { value: "manager", label: "Manager", description: "Manages the team." },
      ]}
      default_role="creator"
      members={{ data: [zoe] }}
      invitations={{ data: [invitation] }}
      {...props}
    />,
  );

  return userEvent.setup();
}

beforeEach(() => {
  resetInertia();
  setRouterErrors({});
});

afterEach(() => {
  vi.unstubAllGlobals();
});

it("opens the first teammate next to the list, and saves a role as it is chosen", async () => {
  const user = open();

  expect(screen.getByRole("heading", { name: "Zoe Park" })).toBeInTheDocument();
  await user.click(screen.getByRole("radio", { name: "Approver" }));

  expect(router.patch).toHaveBeenCalledWith(
    "/organizations/5/members/7",
    { role: "approver" },
    expect.anything(),
  );
  expect(screen.getByRole("radio", { name: "Approver" })).toBeChecked();
});

it("goes back to the saved role when the change is refused", async () => {
  setRouterErrors({ role: "Not allowed." });
  const user = open();

  await user.click(screen.getByRole("radio", { name: "Manager" }));

  expect(screen.getByRole("radio", { name: "Creator" })).toBeChecked();
});

it("limits a teammate to a workspace", async () => {
  const user = open();

  await user.click(screen.getByRole("combobox", { name: "Workspaces" }));
  await user.click(screen.getByRole("option", { name: "Florist" }));
  await user.keyboard("{Escape}");

  expect(router.patch).toHaveBeenCalledWith(
    "/organizations/5/members/7",
    { space_ids: [2] },
    expect.anything(),
  );
});

it("says that a manager with some workspaces can't manage the team", () => {
  open({ members: { data: [{ ...zoe, role: "manager" as never, space_ids: [1] as never }] } });

  expect(screen.getByText(/can't manage the team/)).toBeInTheDocument();
});

it("removes a teammate after asking", async () => {
  const user = open();

  await user.click(screen.getByRole("button", { name: "Remove" }));

  expect(confirm).toHaveBeenCalled();
  expect(router.delete).toHaveBeenCalledWith("/organizations/5/members/7", expect.anything());
});

it("sends an invitation again, or revokes it", async () => {
  const user = open();

  await user.click(screen.getByRole("button", { name: /new@example\.com/ }));
  await user.click(screen.getByRole("button", { name: "Send again" }));
  expect(router.post).toHaveBeenCalledWith(
    "/organizations/5/invitations/3/resend",
    undefined,
    expect.anything(),
  );

  await user.click(screen.getByRole("button", { name: "Revoke" }));
  expect(router.delete).toHaveBeenCalledWith("/organizations/5/invitations/3", expect.anything());
});

it("offers the invite form in place of a teammate", async () => {
  const user = open();

  await user.click(screen.getByRole("button", { name: "Invite" }));

  expect(screen.getByLabelText("Email")).toBeInTheDocument();
  expect(screen.getByRole("combobox", { name: "Workspaces" })).toHaveTextContent("All workspaces");
  expect(screen.queryByRole("heading", { name: "Zoe Park" })).not.toBeInTheDocument();
});

it("opens a teammate over the list on a small screen", async () => {
  const user = open({}, { wide: false });

  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: /Zoe Park/ }));

  expect(within(screen.getByRole("dialog")).getByRole("radiogroup")).toBeInTheDocument();
});

it("only shows the team to people who can't manage it", () => {
  open({ is_owner: false, can_manage_team: false, can_invite_members: false });

  expect(within(screen.getByRole("list", { name: "Members" })).getByText("Zoe Park")).toBeVisible();
  expect(screen.queryByRole("button", { name: /Zoe Park/ })).not.toBeInTheDocument();
  expect(screen.queryByRole("radiogroup")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Leave Studio North" })).toBeInTheDocument();
});

it("doesn't mention workspaces when there is only one", () => {
  open({ spaces: [{ id: 1, name: "Bakery" }], invitations: { data: [] } });

  expect(screen.queryByText(/workspaces/i)).not.toBeInTheDocument();
});
