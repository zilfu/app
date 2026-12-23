// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { formRequests, resetInertia, setFormErrors, setPageProps } from "@/test/inertia";
import SignIn from "./signin";
import SignUp from "./signup";

vi.mock("@inertiajs/react", async () => {
  return await import("@/test/inertia");
});

beforeEach(resetInertia);

/** What a server with Google set up and sign-up open sends to both pages. */
const pageProps = { can_sign_up: true, google_sign_in: true };

describe.each([
  {
    page: "sign-in",
    Component: SignIn,
    title: "Welcome back",
    submit: "Sign in",
    endpoint: "/signin",
    alternate: "Sign up",
    alternateHref: "/signup",
  },
  {
    page: "sign-up",
    Component: SignUp,
    title: "Create your account",
    submit: "Create account",
    endpoint: "/signup",
    alternate: "Sign in",
    alternateHref: "/signin",
  },
])("$page", ({ Component, title, submit, endpoint, alternate, alternateHref }) => {
  async function fillForm() {
    const user = userEvent.setup();

    if (endpoint === "/signup") {
      await user.type(screen.getByLabelText("Name"), "Jane Doe");
    }

    await user.type(screen.getByLabelText("Email"), "jane@example.com");
    await user.type(screen.getByLabelText("Password"), "password123");

    return user;
  }

  it("offers email authentication, Google sign-in, and navigation to the other auth page", () => {
    render(<Component {...pageProps} />);

    expect(screen.getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Zilfu home" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: alternate })).toHaveAttribute("href", alternateHref);
    expect(screen.getByRole("link", { name: "Continue with Google" })).toHaveAttribute(
      "href",
      "/auth/google/redirect",
    );
    expect(screen.getByLabelText("Email")).toHaveAttribute("autocomplete", "email");
    expect(screen.getByLabelText("Password")).toHaveAttribute(
      "autocomplete",
      endpoint === "/signup" ? "new-password" : "current-password",
    );
    if (endpoint === "/signup") {
      expect(screen.getByLabelText("Password")).toHaveAccessibleDescription(
        "Use at least 8 characters.",
      );
    } else {
      expect(screen.getByRole("link", { name: "Forgot password?" })).toHaveAttribute(
        "href",
        "/forgot-password",
      );
    }
  });

  it("submits the entered credentials through Inertia and clears the password", async () => {
    render(<Component {...pageProps} />);
    const user = await fillForm();

    await user.click(screen.getByRole("button", { name: submit }));

    expect(formRequests).toEqual([
      {
        method: "post",
        url: endpoint,
        data: {
          ...(endpoint === "/signup" ? { name: "Jane Doe" } : {}),
          email: "jane@example.com",
          password: "password123",
        },
      },
    ]);
    expect(screen.getByLabelText("Password")).toHaveValue("");
  });

  it("associates server validation errors with the fields and preserves non-secret values", async () => {
    setFormErrors({
      ...(endpoint === "/signup" ? { name: "Please enter your full name." } : {}),
      email: "Please check your email.",
      password: "Please check your password.",
    });
    render(<Component {...pageProps} />);
    const user = await fillForm();

    await user.click(screen.getByRole("button", { name: submit }));

    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription("Please check your email.");
    expect(screen.getByLabelText("Email")).toHaveValue("jane@example.com");
    expect(screen.getByLabelText("Password")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Password")).toHaveAccessibleDescription(
      endpoint === "/signup"
        ? "Use at least 8 characters. Please check your password."
        : "Please check your password.",
    );
    expect(screen.getByLabelText("Password")).toHaveValue("");
    if (endpoint === "/signup") {
      expect(screen.getByLabelText("Name")).toHaveAccessibleDescription(
        "Please enter your full name.",
      );
      expect(screen.getByLabelText("Name")).toHaveValue("Jane Doe");
    }
  });

  it("displays authentication errors returned by Google", () => {
    setPageProps({ flash: { error: "Google did not provide an email address." } });
    render(<Component {...pageProps} />);

    expect(screen.getByRole("alert")).toHaveTextContent("Google did not provide an email address.");
  });
});

describe.each([
  { page: "sign-in", Component: SignIn },
  { page: "sign-up", Component: SignUp },
])("$page without Google keys on the server", ({ Component }) => {
  it("offers only email and password", () => {
    render(<Component {...pageProps} google_sign_in={false} />);

    expect(screen.queryByRole("link", { name: "Continue with Google" })).not.toBeInTheDocument();
    expect(screen.queryByText("Or continue with")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
  });
});

it("does not link to sign-up while it is closed", () => {
  render(<SignIn can_sign_up={false} google_sign_in />);

  expect(screen.queryByRole("link", { name: "Sign up" })).not.toBeInTheDocument();
});

it("tells the first account on a self-hosted server that it will be the administrator", () => {
  setPageProps({ self_hosted: true });
  render(<SignUp google_sign_in />);

  expect(screen.getByText(/it will be the administrator/)).toBeInTheDocument();
  expect(screen.queryByText(/No credit card/)).not.toBeInTheDocument();
});
