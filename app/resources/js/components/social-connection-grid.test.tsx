// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { resetInertia, setPageProps } from "@/test/inertia";
import { SocialConnectionGrid } from "./social-connection-grid";

vi.mock("@inertiajs/react", async () => {
  return await import("@/test/inertia");
});

afterEach(() => {
  resetInertia();
});

function signIn(connectSocials?: string[]) {
  setPageProps({
    auth: {
      user: {
        id: 1,
        name: "Ada",
        email: "ada@example.com",
        email_verified_at: null,
        is_admin: false,
      },
      spaces: [{ id: 1, name: "Space", is_owner: true, permissions: [] }],
    },
    ...(connectSocials ? { connect_socials: connectSocials } : {}),
  });
}

const ALL_TILES = [
  "Threads",
  "Instagram",
  "Facebook Page",
  "LinkedIn",
  "TikTok",
  "Pinterest",
  "X",
  "YouTube",
  "Google Business Profile",
];

it("offers every platform the server has keys for, to any user", () => {
  signIn();

  render(<SocialConnectionGrid />);

  for (const name of ALL_TILES) {
    expect(screen.getByText(name)).toBeInTheDocument();
  }

  expect(screen.getByText("X").closest("a")).toHaveAttribute("href", "/oauth/redirect?social=x");
});

it("carries the return path onto the tile, url-encoded", () => {
  signIn();

  render(<SocialConnectionGrid redirectTo="/settings?panel=accounts" />);

  expect(screen.getByText("YouTube").closest("a")).toHaveAttribute(
    "href",
    "/oauth/redirect?social=youtube&redirect_to=%2Fsettings%3Fpanel%3Daccounts",
  );
});

it("hides every platform the server leaves out", () => {
  signIn(["threads", "youtube"]);

  render(<SocialConnectionGrid />);

  expect(screen.getByText("Threads")).toBeInTheDocument();
  expect(screen.getByText("YouTube")).toBeInTheDocument();
  expect(screen.queryByText("Instagram")).not.toBeInTheDocument();
  expect(screen.queryByText("X")).not.toBeInTheDocument();
});

it("offers nothing when the server has no platform keys at all", () => {
  signIn([]);

  render(<SocialConnectionGrid />);

  for (const name of ALL_TILES) {
    expect(screen.queryByText(name)).not.toBeInTheDocument();
  }
});
