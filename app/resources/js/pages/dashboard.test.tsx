// @vitest-environment jsdom

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SidebarProvider } from "@zilfu/design/sidebar";
import { TooltipProvider } from "@zilfu/design/tooltip";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ConfirmationProvider } from "@/components/confirmation-provider";
import type { Results } from "@/features/dashboard";
import type { Account, SpacePermission } from "@/shared/types";
import { resetInertia, router, setPageProps } from "@/test/inertia";
import Dashboard from "./dashboard";

vi.mock("@inertiajs/react", async () => {
  return await import("@/test/inertia");
});

// The composer has its own tests, so only check what it is opened with.
vi.mock("@/features/posts", () => {
  return {
    PostComposer: ({
      intent,
      open,
      initialSlot,
    }: {
      intent: string;
      open: boolean;
      initialSlot?: { slot: { time: string } } | null;
    }) => {
      return open ? (
        <div role="dialog">
          {intent} at {initialSlot?.slot.time ?? "any time"}
        </div>
      ) : null;
    },
    useDeletePost: () => {
      return { deletePost: vi.fn() };
    },
  };
});

beforeEach(() => {
  vi.stubGlobal("matchMedia", (query: string) => {
    return {
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    };
  });
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  resetInertia();
  vi.unstubAllGlobals();
});

const instagram = {
  id: 7,
  social: "instagram",
  display_name: "Atlas Coffee",
  handler: "atlascoffee",
  avatar: null,
  is_active: true,
  quota_parked_at: null,
  disconnected_at: null,
} satisfies Account;

function figure(key: string, label: string, value: number): Results["figures"][number] {
  return {
    key,
    label,
    value,
    kind: "daily",
    points: [
      { date: "2026-12-25", value: 0 },
      { date: "2026-12-26", value },
    ],
  };
}

function renderDashboard(
  props: Partial<ComponentProps<typeof Dashboard>> = {},
  {
    permissions,
    ...shared
  }: { permissions?: SpacePermission[]; self_hosted?: boolean; quota?: unknown } = {},
) {
  setPageProps({
    auth: {
      user: { id: 1, name: "Ada Lovelace", email: "ada@example.com" },
      spaces: [{ id: 1, name: "Atlas", is_owner: !permissions, permissions }],
    },
    current_space_id: 1,
    ...shared,
  });

  return render(
    <ConfirmationProvider>
      <TooltipProvider>
        <SidebarProvider>
          <Dashboard
            space={{ id: 1, name: "Atlas" }}
            accounts={{ data: [] }}
            account_id={null}
            results={null}
            upcoming={{ data: [] }}
            free_slots={[]}
            bio_url={null}
            rating={null}
            review_url={null}
            {...props}
          />
        </SidebarProvider>
      </TooltipProvider>
    </ConfirmationProvider>,
  );
}

const connected = { accounts: { data: [instagram] }, account_id: 7 };

it("welcomes a new person and lets them connect a network from the empty chart", async () => {
  const user = userEvent.setup();

  renderDashboard();

  expect(screen.getByText("Welcome, Ada")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /Take the tour/ })).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Connect an account" }));

  expect(screen.getByRole("link", { name: "Instagram" })).toHaveAttribute(
    "href",
    "/oauth/redirect?social=instagram&redirect_to=/dashboard",
  );

  await user.click(screen.getByRole("button", { name: "Not now" }));

  expect(screen.queryByRole("link", { name: "Instagram" })).not.toBeInTheDocument();
});

/** The cards on a phone. The sidebar decides what a phone is. */
function phoneCards(...args: Parameters<typeof renderDashboard>) {
  vi.stubGlobal("innerWidth", 375);
  renderDashboard(...args);

  return within(screen.getByRole("region", { name: "Get more out of Zilfu" }));
}

it("starts with connecting an account on a phone, where every card stays in the app", () => {
  const cards = phoneCards();
  const links = cards.getAllByRole("link");

  expect(links).toHaveLength(4);
  expect(links[0]).toHaveTextContent("Connect an account");
  expect(links[0]).toHaveAttribute("href", "/settings/accounts");

  for (const link of links) {
    expect(link).not.toHaveAttribute("target");
    expect(link.getAttribute("href")).toMatch(/^\//);
  }

  expect(cards.queryByRole("button")).not.toBeInTheDocument();
});

it("drops the connect card on a phone once there is an account", () => {
  const cards = phoneCards(connected);

  expect(cards.queryByRole("link", { name: /Connect an account/ })).not.toBeInTheDocument();
});

it("leaves the connect card out for someone who cannot connect", () => {
  const cards = phoneCards({}, { permissions: ["create_posts"] });

  expect(cards.queryByRole("link", { name: /Connect an account/ })).not.toBeInTheDocument();
});

it("does not offer connecting to someone who cannot", () => {
  renderDashboard({}, { permissions: ["create_posts"] });

  expect(screen.queryByRole("button", { name: "Connect an account" })).not.toBeInTheDocument();
  expect(
    screen.getByText("A workspace manager can connect an account for your team."),
  ).toBeInTheDocument();
});

it("switches the chart between the figures", async () => {
  const user = userEvent.setup();

  renderDashboard({
    ...connected,
    results: {
      state: "ready",
      figures: [figure("views", "Views", 0), figure("followers", "Followers", 6829)],
    },
  });

  const figures = screen.getByRole("group", { name: "Figure on the chart" });

  expect(within(figures).getByRole("button", { name: /Followers/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  await user.click(within(figures).getByRole("button", { name: /Views/ }));

  expect(within(figures).getByRole("button", { name: /Views/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

it("keeps the chart up while a saved post reloads the page", () => {
  const results: Results = { state: "ready", figures: [figure("views", "Views", 50)] };
  const { rerender } = renderDashboard({ ...connected, results });

  const page = (accountId: number) => {
    return (
      <ConfirmationProvider>
        <TooltipProvider>
          <SidebarProvider>
            <Dashboard
              space={{ id: 1, name: "Atlas" }}
              accounts={{ data: [instagram, { ...instagram, id: 8 }] }}
              account_id={accountId}
              upcoming={{ data: [] }}
              free_slots={[]}
              bio_url={null}
              rating={null}
              review_url={null}
            />
          </SidebarProvider>
        </TooltipProvider>
      </ConfirmationProvider>
    );
  };

  rerender(page(7));
  expect(screen.getByRole("group", { name: "Figure on the chart" })).toBeInTheDocument();

  rerender(page(8));
  expect(screen.queryByRole("group", { name: "Figure on the chart" })).not.toBeInTheDocument();
});

it.each([
  ["never_published", "Instagram is connected"],
  ["quiet", "No posts in the last 30 days"],
  ["collecting", "Your numbers are on the way"],
  ["unavailable", "No numbers for this account"],
] as const)("says why the chart is empty: %s", (state, title) => {
  renderDashboard({ ...connected, results: { state, figures: [] } });

  expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
});

it("saves the stars and offers a review whatever the score", async () => {
  const user = userEvent.setup();

  renderDashboard({ ...connected, review_url: "https://example.com/review" });

  expect(screen.getByText("Rate it in one tap")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "2 stars" }));

  expect(router.post).toHaveBeenCalledWith("/rating", { stars: 2 }, expect.anything());
  expect(screen.getByRole("link", { name: "Write a review" })).toHaveAttribute(
    "href",
    "https://example.com/review",
  );
});

it("points at the feedback board until there is a review page", () => {
  renderDashboard({ ...connected, rating: 5 });

  expect(screen.getByRole("link", { name: "Tell us more" })).toHaveAttribute(
    "href",
    "https://zilfu.featurebase.app/",
  );
});

it("does not ask for stars on a server of your own", () => {
  renderDashboard(connected, { self_hosted: true });

  expect(screen.queryByText("How is Zilfu so far?")).not.toBeInTheDocument();
  expect(screen.queryByText("Free on every plan")).not.toBeInTheDocument();
});

it("leaves out what a member cannot open", () => {
  renderDashboard(connected, { permissions: [] });

  expect(screen.getByRole("link", { name: /Plan posts with AI/ })).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: /link page/ })).not.toBeInTheDocument();
  expect(screen.queryByRole("link", { name: /Invite a teammate/ })).not.toBeInTheDocument();
  expect(screen.getByText("Nothing is scheduled yet.")).toBeInTheDocument();
});

it("opens the composer at the free time that was pressed", async () => {
  const user = userEvent.setup();
  const slot = new Date();

  slot.setDate(slot.getDate() + 1);
  slot.setHours(18, 15, 0, 0);

  renderDashboard({ ...connected, free_slots: [slot.toISOString()] });

  await user.click(screen.getByRole("button", { name: /Tomorrow, 18:15/ }));

  expect(screen.getByRole("dialog")).toHaveTextContent("create at 18:15:00");
});
