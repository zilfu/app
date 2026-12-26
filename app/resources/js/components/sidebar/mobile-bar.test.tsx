// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { SidebarProvider } from "@zilfu/design/sidebar";
import { beforeEach, expect, it, vi } from "vitest";
import { MobileBar } from "./mobile-bar";

vi.mock("@inertiajs/react", async () => {
  return await import("@/test/inertia");
});

beforeEach(() => {
  vi.stubGlobal("matchMedia", (query: string) => {
    return {
      matches: true,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    };
  });
});

it("opens the sidebar, or leads back up from a page one level down", () => {
  const { rerender } = render(<MobileBar title="Settings" />, { wrapper: SidebarProvider });

  expect(screen.getByRole("button", { name: /Toggle Sidebar/ })).toBeInTheDocument();

  rerender(<MobileBar back={{ href: "/settings", label: "Settings" }} />);

  expect(screen.getByRole("link", { name: "Settings" })).toHaveAttribute("href", "/settings");
  expect(screen.queryByRole("button", { name: /Toggle Sidebar/ })).not.toBeInTheDocument();
});
