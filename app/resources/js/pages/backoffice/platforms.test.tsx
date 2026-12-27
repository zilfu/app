// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import { UserPlatforms } from "@/features/backoffice";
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

const threads: BackofficePlatform = { id: "threads", enabled: true, missing_env: [], people: 0 };

const facebook: BackofficePlatform = {
  id: "facebook",
  enabled: false,
  missing_env: [],
  people: 0,
};

const x: BackofficePlatform = {
  id: "x",
  enabled: true,
  missing_env: ["X_CLIENT_ID", "X_CLIENT_SECRET"],
  people: 0,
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
  expect(row.getByRole("switch", { name: "X for everyone" })).toBeChecked();

  expect(screen.getByText("available").parentElement).toHaveTextContent("1 of 3 available");
});

it("turns a platform off and on", async () => {
  render(<Platforms platforms={[threads, facebook]} />);

  await userEvent.click(screen.getByRole("switch", { name: "Threads for everyone" }));
  expect(router.post).toHaveBeenLastCalledWith(
    "/backoffice/platforms/threads",
    { enabled: false },
    { preserveScroll: true },
  );

  await userEvent.click(screen.getByRole("switch", { name: "Facebook for everyone" }));
  expect(router.post).toHaveBeenLastCalledWith(
    "/backoffice/platforms/facebook",
    { enabled: true },
    { preserveScroll: true },
  );
});

it("says when only picked users have a platform", () => {
  render(<Platforms platforms={[threads, { ...facebook, people: 2 }]} />);

  const row = within(screen.getByRole("row", { name: /Facebook/ }));

  expect(row.getByText("Picked users")).toBeTruthy();
  expect(row.getByRole("cell", { name: "2" })).toBeTruthy();
  expect(row.getByRole("switch", { name: "Facebook for everyone" })).not.toBeChecked();
});

it("gives a platform that is off to one user", async () => {
  render(
    <UserPlatforms
      userId={7}
      platforms={[
        { id: "facebook", enabled: false },
        { id: "x", enabled: true },
      ]}
    />,
  );

  expect(within(screen.getByRole("row", { name: /Facebook/ })).getByText("No")).toBeTruthy();
  expect(screen.getByRole("switch", { name: "X for this user" })).toBeChecked();

  await userEvent.click(screen.getByRole("switch", { name: "Facebook for this user" }));

  expect(router.post).toHaveBeenLastCalledWith(
    "/backoffice/users/7/platforms/facebook",
    { enabled: true },
    { preserveScroll: true },
  );
});

it("shows no platforms on a user's page while every platform is on", () => {
  const { container } = render(<UserPlatforms userId={7} platforms={[]} />);

  expect(container).toBeEmptyDOMElement();
});
