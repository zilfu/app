// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { formRequests, resetInertia, setFormErrors, setPageProps } from "@/test/inertia";
import ForgotPassword from "./forgot-password";
import ResetPassword from "./reset-password";

vi.mock("@inertiajs/react", async () => {
  return await import("@/test/inertia");
});

beforeEach(resetInertia);

it("asks for a link and confirms it", async () => {
  const { rerender } = render(<ForgotPassword />);

  await userEvent.type(screen.getByLabelText("Email"), "jane@example.com");
  await userEvent.click(screen.getByRole("button", { name: "Send the link" }));

  expect(formRequests).toEqual([
    { method: "post", url: "/forgot-password", data: { email: "jane@example.com" } },
  ]);

  setPageProps({ flash: { success: "We sent it a link." } });
  rerender(<ForgotPassword />);

  expect(screen.getByRole("status")).toHaveTextContent("We sent it a link.");
});

it("sends the new password with the link's token and address", async () => {
  render(<ResetPassword token="tok" email="jane@example.com" />);

  await userEvent.type(screen.getByLabelText("New password"), "new-password");
  await userEvent.click(screen.getByRole("button", { name: "Save the new password" }));

  expect(formRequests).toEqual([
    {
      method: "post",
      url: "/reset-password",
      data: { token: "tok", email: "jane@example.com", password: "new-password" },
    },
  ]);
  expect(screen.getByLabelText("New password")).toHaveValue("");
});

it("shows what is wrong with the new password", async () => {
  setFormErrors({ password: "Too short." });
  render(<ResetPassword token="tok" email="jane@example.com" />);

  await userEvent.type(screen.getByLabelText("New password"), "new-password");
  await userEvent.click(screen.getByRole("button", { name: "Save the new password" }));

  expect(screen.getByLabelText("New password")).toHaveAccessibleDescription(
    "Use at least 8 characters. Too short.",
  );
});
