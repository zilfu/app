// @vitest-environment jsdom

import { render, screen, within } from "@testing-library/react";
import { SidebarProvider } from "@zilfu/design/sidebar";
import { TooltipProvider } from "@zilfu/design/tooltip";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { resetInertia, setPageProps } from "@/test/inertia";
import { BackofficeSidebar } from "./backoffice-sidebar";

vi.mock("@inertiajs/react", async () => {
  return await import("@/test/inertia");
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

function renderSidebar() {
  return render(
    <TooltipProvider>
      <SidebarProvider>
        <BackofficeSidebar />
      </SidebarProvider>
    </TooltipProvider>,
  );
}

/** Get the pages listed under a label. */
function pages(group: string) {
  return within(screen.getByRole("list", { name: group }))
    .getAllByRole("link")
    .map((link) => {
      return link.textContent;
    });
}

it("keeps account details out of the backoffice sidebar", () => {
  setPageProps({
    auth: {
      user: {
        id: 1,
        name: "Admin User",
        email: "admin@example.com",
        email_verified_at: null,
        is_admin: true,
      },
      spaces: [],
    },
  });

  renderSidebar();

  expect(screen.queryByText("Admin User")).not.toBeInTheDocument();
  expect(screen.queryByText("admin@example.com")).not.toBeInTheDocument();
  expect(screen.queryByText("App owner only")).not.toBeInTheDocument();
  expect(screen.getByText("Backoffice")).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Backoffice" })).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Back to app" })).toHaveAttribute("href", "/dashboard");
});

it("groups the pages by what they are for", () => {
  renderSidebar();

  expect(pages("Customers")).toEqual(["Users", "Posts"]);
  expect(pages("System")).toEqual(["Webhooks", "Feature flags", "Social platforms"]);
});
