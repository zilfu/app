// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import { UserFlags } from "@/features/backoffice";
import type { BackofficeFlag } from "@/features/backoffice";
import { resetInertia, router } from "@/test/inertia";
import Flags from "./flags";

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

const assistant: BackofficeFlag = {
  name: "assistant",
  label: "Assistant",
  description: "The chat page.",
  everyone: false,
  people: 0,
};

beforeEach(() => {
  resetInertia();
});

function everyoneSwitch() {
  return screen.getByRole("switch", { name: "Assistant for everyone" });
}

it("says who has each flag", () => {
  const { rerender } = render(<Flags flags={[{ ...assistant, people: 3 }]} />);

  expect(screen.getByRole("cell", { name: "3" })).toBeTruthy();
  expect(everyoneSwitch().getAttribute("aria-checked")).toBe("false");

  rerender(<Flags flags={[{ ...assistant, everyone: true, people: 3 }]} />);
  expect(screen.getByRole("cell", { name: "3" })).toBeTruthy();
  expect(everyoneSwitch().getAttribute("aria-checked")).toBe("true");
});

it("counts the flags that are on for everyone", () => {
  render(
    <Flags flags={[assistant, { ...assistant, name: "inbox", label: "Inbox", everyone: true }]} />,
  );

  expect(screen.getByText("features,").parentElement?.textContent).toBe(
    "2 features, 1 on for everyone",
  );
});

it("turns a flag on for everyone", async () => {
  render(<Flags flags={[assistant]} />);

  await userEvent.click(screen.getByRole("switch", { name: "Assistant for everyone" }));

  expect(router.post).toHaveBeenCalledWith(
    "/backoffice/flags/assistant",
    { enabled: true },
    { preserveScroll: true },
  );
});

it("turns a flag off for everyone", async () => {
  render(<Flags flags={[{ ...assistant, everyone: true }]} />);

  await userEvent.click(screen.getByRole("switch", { name: "Assistant for everyone" }));

  expect(router.post).toHaveBeenCalledWith(
    "/backoffice/flags/assistant",
    { enabled: false },
    { preserveScroll: true },
  );
});

it("turns a flag on for one user", async () => {
  render(<UserFlags userId={7} flags={[{ ...assistant, enabled: false }]} />);

  await userEvent.click(screen.getByRole("switch", { name: "Assistant for this user" }));

  expect(router.post).toHaveBeenCalledWith(
    "/backoffice/users/7/flags/assistant",
    { enabled: true },
    { preserveScroll: true },
  );
});

it("says when a user has a flag because everyone does", () => {
  render(<UserFlags userId={7} flags={[{ ...assistant, everyone: true, enabled: false }]} />);

  expect(screen.getByText("Yes, on for everyone")).toBeTruthy();
  expect(
    screen.getByRole("switch", { name: "Assistant for this user" }).getAttribute("aria-checked"),
  ).toBe("false");
});
