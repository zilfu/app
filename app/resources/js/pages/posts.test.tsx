// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { ConfirmationProvider } from "@/components/confirmation-provider";
import type { Post, Space } from "@/shared/types";
import { resetInertia } from "@/test/inertia";
import Posts from "./posts";

vi.mock("@inertiajs/react", async () => {
  return await import("@/test/inertia");
});

const request = vi.hoisted(() => {
  return vi.fn();
});

vi.mock("@/shared/lib/api", () => {
  return { $fetch: request };
});

const space: Space = { id: 3, name: "Test space" };

const published = {
  id: 12,
  content: "Already live",
  status: "1",
  scheduled_at: null,
  published_at: new Date().toISOString(),
  metadata: { permalink: "https://example.com/live-post" },
  analytics: null,
  cluster_id: "c-1",
  account_id: 1,
  account: {
    id: 1,
    social: "threads",
    display_name: "My Brand",
    handler: "brand",
    avatar: null,
    is_active: true,
    quota_parked_at: null,
    disconnected_at: null,
  },
  children: [],
  media: [],
} as unknown as Post;

beforeEach(() => {
  resetInertia();
  localStorage.clear();
  request.mockReset();
  request.mockImplementation((url: string) => {
    return Promise.resolve(
      url.includes("/posts?") ? { data: [published], meta: { last_page: 1 } } : { data: [] },
    );
  });
});

it("shows a published post from the calendar that the current tab doesn't list", async () => {
  render(
    <ConfirmationProvider>
      <Posts
        space={space}
        accounts={{ data: [] }}
        filters={{ tab: "queue", statuses: [], account_ids: [], sort: "newest" }}
        counts={{ errors: 0, queue: 0, drafts: 0, sent: 1 }}
      />
    </ConfirmationProvider>,
  );

  await userEvent.click(await screen.findByRole("button", { name: /Already live/ }));

  expect(await screen.findByRole("heading", { name: "View Post" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /Open on Threads/ })).toHaveAttribute(
    "href",
    "https://example.com/live-post",
  );
});
