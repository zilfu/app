// @vitest-environment jsdom

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { beforeEach, expect, it, vi } from "vitest";
import { ConfirmationProvider } from "@/components/confirmation-provider";
import { $fetch } from "@/shared/lib/api";
import type { Account } from "@/shared/types";
import { resetInertia, router, setPageProps, setRouterErrors } from "@/test/inertia";
import { AccountsContent } from "./accounts-content";

vi.mock("@inertiajs/react", async () => {
  return await import("@/test/inertia");
});

vi.mock("@/shared/lib/api", () => {
  return {
    $fetch: vi.fn(async () => {
      return {
        id: 9,
        url: "https://zilfu.test/connect/new-token",
        expires_at: new Date(Date.now() + 48 * 3600 * 1000).toISOString(),
      };
    }),
  };
});

vi.mock("sonner", () => {
  return { toast: { error: vi.fn(), success: vi.fn() } };
});

const space = { id: 3, name: "My Space" };

const account: Account = {
  id: 7,
  social: "facebook",
  display_name: "Acme Studio",
  handler: "Acme Studio",
  profile_url: "https://www.facebook.com/102938475",
  avatar: null,
  is_active: true,
  quota_parked_at: null,
  disconnected_at: null,
};

/** A plan with room for the given number of active accounts. */
function quotaCapping(cap: number | null) {
  return {
    subscribed: false,
    is_gifted: false,
    plan: "free",
    plan_label: "Free",
    accounts_used: 300,
    max_connectable_accounts: cap,
    posts_used_this_month: 0,
    monthly_post_limit: null,
    on_trial: false,
    trial_ends_at: null,
    has_payment_method: false,
    past_due: false,
  };
}

function renderAccounts(
  accounts: Array<Partial<Account>> = [{}],
  connectLinks?: {
    available: boolean;
    can_upgrade: boolean;
    active: { id: number; url: string; expires_at: string } | null;
  },
  clientAccountIds: number[] = [],
) {
  return render(
    <ConfirmationProvider>
      <AccountsContent
        space={space}
        connect_links={connectLinks}
        client_account_ids={clientAccountIds}
        accounts={{
          data: accounts.map((overrides, index) => {
            return { ...account, id: 7 + index, ...overrides };
          }),
        }}
      />
    </ConfirmationProvider>,
  );
}

async function openMenu(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Actions for Acme Studio" }));
}

beforeEach(() => {
  resetInertia();
  vi.restoreAllMocks();
});

it("links the view option to the account's profile on the platform", async () => {
  const user = userEvent.setup();

  renderAccounts();

  await openMenu(user);

  expect(screen.getByRole("menuitem", { name: "View account" })).toHaveAttribute(
    "href",
    "https://www.facebook.com/102938475",
  );
});

it("omits the view option when the platform has no addressable profile", async () => {
  const user = userEvent.setup();

  renderAccounts([{ profile_url: null }]);

  await openMenu(user);

  expect(screen.getByRole("menuitem", { name: "Delete account" })).toBeInTheDocument();
  expect(screen.queryByRole("menuitem", { name: "View account" })).not.toBeInTheDocument();
});

it("names the account in the question it asks first", async () => {
  const user = userEvent.setup();

  renderAccounts();

  await openMenu(user);
  await user.click(screen.getByRole("menuitem", { name: "Delete account" }));

  expect(
    await screen.findByRole("alertdialog", { name: 'Delete "Acme Studio"?' }),
  ).toBeInTheDocument();
  expect(router.delete).not.toHaveBeenCalled();
});

it("deletes the account from the menu once confirmed", async () => {
  const user = userEvent.setup();

  renderAccounts();

  await openMenu(user);
  await user.click(screen.getByRole("menuitem", { name: "Delete account" }));
  await user.click(await screen.findByRole("button", { name: "Delete" }));

  expect(router.delete).toHaveBeenCalledWith("/spaces/3/accounts/7");
});

it("keeps a healthy card free of buttons, with reconnect in its menu", async () => {
  const user = userEvent.setup();

  renderAccounts();

  expect(screen.queryByRole("link", { name: "Reconnect Acme Studio" })).not.toBeInTheDocument();

  await openMenu(user);

  expect(screen.getByRole("menuitem", { name: "Reconnect" })).toHaveAttribute(
    "href",
    "/oauth/redirect?social=facebook&reconnect=7",
  );
});

it.each([
  ["dead", { disconnected_at: "2026-08-01T00:00:00+00:00" }],
  ["degraded", { unavailable_capabilities: ["inbox"] }],
] as const)("puts reconnect on the card of a %s connection", (_, overrides) => {
  renderAccounts([{ ...overrides } as Partial<Account>]);

  expect(screen.getByRole("link", { name: "Reconnect Acme Studio" })).toHaveAttribute(
    "href",
    "/oauth/redirect?social=facebook&reconnect=7",
  );
});

it("names the features a degraded connection lost", () => {
  renderAccounts([{ unavailable_capabilities: ["first_comment", "inbox"] }]);

  expect(screen.getByText("Follow-up comments, Inbox")).toBeInTheDocument();
});

it("spells out what the colour means for a reader who cannot see it", () => {
  renderAccounts([{ unavailable_capabilities: ["inbox"] }]);

  expect(screen.getByText(/Unavailable:/)).toHaveClass("sr-only");
});

it("keeps the status on the handle's line so every card is the same height", () => {
  renderAccounts([
    { handler: "acme.broken", unavailable_capabilities: ["inbox"] },
    { handler: "acme.healthy" },
  ]);

  expect(screen.queryByText("acme.broken")).not.toBeInTheDocument();
  expect(screen.getByText("Inbox")).toBeInTheDocument();
  expect(screen.getByText("acme.healthy")).toBeInTheDocument();
});

it("says what a dead connection costs, now that no banner does", () => {
  renderAccounts([{ disconnected_at: "2026-08-01T00:00:00+00:00" }]);

  expect(screen.getByText("Reconnect required")).toBeInTheDocument();
  expect(
    screen.getByTitle(/Publishing is paused until this account is reconnected/),
  ).toBeInTheDocument();
});

it("does not list lost features on top of a dead connection", () => {
  renderAccounts([
    {
      disconnected_at: "2026-08-01T00:00:00+00:00",
      unavailable_capabilities: ["first_comment", "inbox"],
    },
  ]);

  expect(screen.getByText("Reconnect required")).toBeInTheDocument();
  expect(screen.queryByText("Follow-up comments, Inbox")).not.toBeInTheDocument();
});

it("leaves a healthy card with nothing to say", () => {
  const { container } = renderAccounts();

  expect(screen.queryByText(/Unavailable:/)).not.toBeInTheDocument();
  expect(screen.queryByText(/Reconnect required/)).not.toBeInTheDocument();
  expect(screen.getByText("Acme Studio", { selector: "p.text-xs" })).toBeInTheDocument();
  expect(container.querySelector(".grid")).toHaveClass("sm:grid-cols-2");
});

it("offers the connect grid instead of a roster when nothing is connected", () => {
  renderAccounts([]);

  expect(screen.getByText("Connect your first account")).toBeInTheDocument();
  expect(screen.queryByText("Add an account")).not.toBeInTheDocument();
});

it("shows the error half of an OAuth round-trip, since success is a toast", () => {
  setPageProps({
    flash: {
      oauth_error: { title: "LinkedIn authorized the wrong account.", description: "Try again." },
    },
  });

  renderAccounts();

  const alert = screen.getByText("LinkedIn authorized the wrong account.").closest("div")!;

  expect(within(alert).getByText("Try again.")).toBeInTheDocument();
});

it("explains a plan-parked account in the plan's terms, not a reconnect's", () => {
  renderAccounts([
    {
      is_active: false,
      quota_parked_at: "2026-08-20T00:00:00+00:00",
      disconnected_at: "2026-08-01T00:00:00+00:00",
    },
  ]);

  expect(screen.getByText("Paused — plan limit")).toBeInTheDocument();
  expect(screen.queryByText("Reconnect required")).not.toBeInTheDocument();
  expect(screen.getByTitle(/Upgrade, or pause another account/)).toBeInTheDocument();
});

it("states a pause the user chose without alarming about it", () => {
  const { container } = renderAccounts([{ is_active: false }]);

  expect(screen.getByText("Paused")).toBeInTheDocument();
  expect(screen.getByTitle(/stays connected but publishes nothing/)).toBeInTheDocument();
  expect(container.querySelector(".from-primary\\/5")).toBeNull();
  expect(container.querySelector(".from-destructive\\/5")).toBeNull();
});

it("pauses an active account from its menu", async () => {
  const user = userEvent.setup();

  renderAccounts();

  await openMenu(user);
  await user.click(screen.getByRole("menuitem", { name: "Pause publishing" }));

  expect(router.patch).toHaveBeenCalledWith(
    "/spaces/3/accounts/7",
    { is_active: false },
    expect.objectContaining({ preserveScroll: true }),
  );
});

it("resumes a parked account from its card", async () => {
  const user = userEvent.setup();

  setPageProps({ quota: quotaCapping(2) });
  renderAccounts([{ is_active: false, quota_parked_at: "2026-08-20T00:00:00+00:00" }]);

  await user.click(screen.getByRole("button", { name: "Resume Acme Studio" }));

  expect(router.patch).toHaveBeenCalledWith(
    "/spaces/3/accounts/7",
    { is_active: true },
    expect.objectContaining({ preserveScroll: true }),
  );
});

it("blocks an activation the plan has no room for, and says why", () => {
  setPageProps({ quota: quotaCapping(1) });
  renderAccounts([{ display_name: "Kept" }, { display_name: "Parked", is_active: false }]);

  expect(
    screen.getByRole("button", { name: /^Resume Parked — Your plan has no room/ }),
  ).toBeDisabled();
  expect(screen.getByTitle(/Pause one to make space/)).toBeInTheDocument();
});

it("holds nothing back on an uncapped plan", () => {
  setPageProps({ quota: { ...quotaCapping(1), is_gifted: true } });
  renderAccounts([{ display_name: "Kept" }, { display_name: "Parked", is_active: false }]);

  expect(screen.getByRole("button", { name: "Resume Parked" })).toBeEnabled();
  expect(screen.queryByTitle(/Pause one to make space/)).not.toBeInTheDocument();
});

it("shows a refusal the server flashed back rather than swallowing it", () => {
  setPageProps({ flash: { error: "Your plan covers 2 active accounts." } });

  renderAccounts([{ is_active: false }]);

  expect(screen.getByText("Your plan covers 2 active accounts.")).toBeInTheDocument();
});

it("reports a refusal the page was too stale to predict", async () => {
  const user = userEvent.setup();

  setRouterErrors({ is_active: "Your plan covers 2 active accounts." });
  renderAccounts([{ is_active: false }]);

  await user.click(screen.getByRole("button", { name: "Resume Acme Studio" }));

  expect(toast.error).toHaveBeenCalledWith("Couldn't resume that account", {
    description: "Your plan covers 2 active accounts.",
  });
});

it("offers a client link on a paid plan", () => {
  renderAccounts([{}], { available: true, can_upgrade: true, active: null });

  expect(screen.getByRole("button", { name: "Create client link" })).toBeInTheDocument();
});

it("shows the active link inline, ready to copy, replace or revoke", () => {
  const inAWhile = new Date(Date.now() + 30 * 3600 * 1000).toISOString();
  const url = "https://zilfu.test/connect/abc";

  renderAccounts([{}], {
    available: true,
    can_upgrade: true,
    active: { id: 5, url, expires_at: inAWhile },
  });

  expect(screen.getByRole("textbox", { name: "Client link" })).toHaveValue(url);
  expect(screen.getByRole("button", { name: "Copy" })).toBeInTheDocument();
  expect(screen.getByText(/expires in 30h/)).toBeInTheDocument();

  expect(screen.getByRole("button", { name: "Replace link" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Revoke link" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Create client link" })).not.toBeInTheDocument();
});

it.each([
  ["Create client link", null, "/spaces/3/connect-links", "POST"],
  ["Replace link", 5, "/spaces/3/connect-links", "POST"],
  ["Revoke link", 5, "/spaces/3/connect-links/5", "DELETE"],
] as const)("reloads the link after %s", async (button, activeId, url, method) => {
  const user = userEvent.setup();

  renderAccounts([{}], {
    available: true,
    can_upgrade: true,
    active: activeId && {
      id: activeId,
      url: "https://zilfu.test/connect/abc",
      expires_at: new Date(Date.now() + 30 * 3600 * 1000).toISOString(),
    },
  });

  await user.click(screen.getByRole("button", { name: button }));

  expect($fetch).toHaveBeenCalledWith(url, { method });
  expect(router.reload).toHaveBeenCalledWith({ only: ["connect_links"] });
});

it("marks an account the client holds and points a broken one at the client link", () => {
  renderAccounts(
    [{ disconnected_at: "2026-11-01T00:00:00Z" }],
    { available: true, can_upgrade: true, active: null },
    [7],
  );

  expect(screen.getByText("Client")).toBeInTheDocument();
  expect(screen.getByTitle(/send them your client link/)).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Reconnect Acme Studio" })).not.toBeInTheDocument();
});

it("points an unpaid plan at upgrading instead of minting links", () => {
  renderAccounts([{}], { available: false, can_upgrade: true, active: null });

  expect(screen.queryByRole("button", { name: "Create client link" })).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Upgrade" })).toHaveAttribute(
    "href",
    "/settings/subscription",
  );
});

it("tells a member to ask the owner rather than sending them to their own billing", () => {
  renderAccounts([{}], { available: false, can_upgrade: false, active: null });

  expect(screen.queryByRole("link", { name: "Upgrade" })).not.toBeInTheDocument();
  expect(screen.getByText(/Ask the workspace owner to upgrade/)).toBeInTheDocument();
});
