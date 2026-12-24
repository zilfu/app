// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { formRequests, resetInertia, router, setFormErrors, setPageProps } from "@/test/inertia";
import VerifyEmail from "./verify-email";

vi.mock("@inertiajs/react", async () => {
  return await import("@/test/inertia");
});

beforeEach(resetInertia);

it("names the address the code went to and asks for a new one on request", async () => {
  render(<VerifyEmail email="jane@example.com" />);

  expect(screen.getByRole("heading", { level: 1, name: "Check your email" })).toBeInTheDocument();
  expect(screen.getByText("jane@example.com")).toBeInTheDocument();

  await userEvent.click(screen.getByRole("button", { name: "Send a new code" }));

  expect(router.post).toHaveBeenCalledWith(
    "/email/verification-notification",
    {},
    expect.objectContaining({ preserveScroll: true }),
  );
});

it("confirms a resent code", () => {
  setPageProps({ flash: { success: "We sent you a new code." } });

  render(<VerifyEmail email="jane@example.com" />);

  expect(screen.getByRole("status")).toHaveTextContent("We sent you a new code.");
});

it("sends a pasted code without its spaces", async () => {
  render(<VerifyEmail email="jane@example.com" />);

  await userEvent.click(screen.getByLabelText("Code"));
  await userEvent.paste(" 012 345 ");
  await userEvent.click(screen.getByRole("button", { name: "Confirm email" }));

  expect(formRequests).toEqual([
    { method: "post", url: "/email/verify", data: { code: "012345" } },
  ]);
});

it("shows why a code was refused", async () => {
  setFormErrors({ code: "That code is wrong." });
  render(<VerifyEmail email="jane@example.com" />);

  await userEvent.type(screen.getByLabelText("Code"), "123456");
  await userEvent.click(screen.getByRole("button", { name: "Confirm email" }));

  expect(screen.getByLabelText("Code")).toHaveAccessibleDescription("That code is wrong.");
});
