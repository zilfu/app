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

it("offers the backoffice to an administrator", async () => {
  await openMenu({ isAdmin: true });

  expect(screen.getByRole("menuitem", { name: "Backoffice" })).toHaveAttribute(
    "href",
    "/backoffice",
  );
});

it("hides the backoffice from everyone else", async () => {
  await openMenu({ isAdmin: false });

  expect(screen.queryByRole("menuitem", { name: "Backoffice" })).not.toBeInTheDocument();
});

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
