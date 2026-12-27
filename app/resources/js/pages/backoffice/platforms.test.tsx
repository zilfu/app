// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import type { BackofficePlatform } from "@/features/backoffice";
import { resetInertia, router } from "@/test/inertia";
import Platforms from "./platforms";

vi.mock("@inertiajs/react", async () => {
  return await import("@/test/inertia");
});
vi.mock("@/layouts/backoffice-layout", () => {
  return {
    BackofficeLayout: ({ children }: { children: ReactNode }) => {
      return children;
    },
  };
});

const threads: BackofficePlatform = { id: "threads", enabled: true, missing_env: [] };
const facebook: BackofficePlatform = { id: "facebook", enabled: false, missing_env: [] };

const x: BackofficePlatform = {
  id: "x",
  enabled: true,
  missing_env: ["X_CLIENT_ID", "X_CLIENT_SECRET"],
};

beforeEach(() => {
  resetInertia();
});

it("says which platforms are available, off or missing their env", () => {
  render(<Platforms platforms={[threads, facebook, x]} />);

  expect(within(screen.getByRole("row", { name: /Threads/ })).getByText("Available")).toBeTruthy();
  expect(within(screen.getByRole("row", { name: /Facebook/ })).getByText("Off")).toBeTruthy();

  const row = within(screen.getByRole("row", { name: /X_CLIENT_ID/ }));

  expect(row.getByText("Missing env")).toBeTruthy();
  expect(row.getByText("X_CLIENT_ID, X_CLIENT_SECRET")).toBeTruthy();
  expect(row.getByRole("switch", { name: "X enabled" })).toBeChecked();

  expect(screen.getByText("available").parentElement).toHaveTextContent("1 of 3 available");
});

it("turns a platform off and on", async () => {
  render(<Platforms platforms={[threads, facebook]} />);

  await userEvent.click(screen.getByRole("switch", { name: "Threads enabled" }));
  expect(router.post).toHaveBeenLastCalledWith(
    "/backoffice/platforms/threads",
    { enabled: false },
    { preserveScroll: true },
  );

  await userEvent.click(screen.getByRole("switch", { name: "Facebook enabled" }));
  expect(router.post).toHaveBeenLastCalledWith(
    "/backoffice/platforms/facebook",
    { enabled: true },
    { preserveScroll: true },
  );
});
