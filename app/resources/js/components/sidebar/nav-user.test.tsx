// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SidebarProvider } from "@zilfu/design/sidebar";
import { TooltipProvider } from "@zilfu/design/tooltip";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { resetInertia, setPageProps } from "@/test/inertia";
import { NavUser } from "./nav-user";

vi.mock("@inertiajs/react", async () => {
  return await import("@/test/inertia");
});

const consent = vi.hoisted(() => {
  return { asksForConsent: true };
});

vi.mock("@/telemetry", () => {
  return {
    telemetry: { openSettings: vi.fn() },
    get asksForConsent() {
      return consent.asksForConsent;
    },
  };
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
  return resetInertia();
});

async function openMenu({ isAdmin }: { isAdmin: boolean }) {
  setPageProps({
    auth: {
      user: {
        id: 1,
        name: "Ada",
        email: "ada@example.com",
        email_verified_at: null,
        is_admin: isAdmin,
      },
      spaces: [{ id: 1, name: "Space", is_owner: true, role: "owner", permissions: [] }],
    },
    current_space_id: 1,
  });

  const view = render(
    <TooltipProvider>
      <SidebarProvider>
        <NavUser />
      </SidebarProvider>
    </TooltipProvider>,
  );

  await userEvent.click(screen.getByRole("button", { name: /Ada/ }));

  return view;
}

/** The way in to /backoffice. It is the only entry point the section has, so
 * losing it from this menu makes the whole thing URL-only again. */
it("offers the backoffice to an administrator", async () => {
  await openMenu({ isAdmin: true });

  expect(screen.getByRole("menuitem", { name: "Backoffice" })).toHaveAttribute(
    "href",
    "/backoffice",
  );
});

/** Everyone else is refused by the route anyway — this keeps them from finding
 * a door that only ever answers 403. */
it("hides the backoffice from everyone else", async () => {
  await openMenu({ isAdmin: false });

  expect(screen.queryByRole("menuitem", { name: "Backoffice" })).not.toBeInTheDocument();
});

/** The sidebar's Settings row opens all of these, a few rows above this menu. */
it("does not repeat the organization's settings, even to an owner", async () => {
  await openMenu({ isAdmin: false });

  for (const name of ["Team", "Settings", "Plan & billing"]) {
    expect(screen.queryByRole("menuitem", { name })).not.toBeInTheDocument();
  }
});

it("offers cookie settings only where there are optional cookies", async () => {
  const { unmount } = await openMenu({ isAdmin: false });

  expect(screen.getByRole("menuitem", { name: "Cookie settings" })).toBeInTheDocument();

  unmount();
  consent.asksForConsent = false;
  await openMenu({ isAdmin: false });

  expect(screen.queryByRole("menuitem", { name: "Cookie settings" })).not.toBeInTheDocument();
});
