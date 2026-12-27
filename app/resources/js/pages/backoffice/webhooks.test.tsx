// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps, ReactNode } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import type { BackofficeWebhookEvent, BackofficeWebhookPlatform } from "@/features/backoffice";
import { resetInertia, router } from "@/test/inertia";
import Webhooks from "./webhooks";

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

const threads: BackofficeWebhookPlatform = {
  platform: "threads",
  status: "ok",
  last_received_at: new Date().toISOString(),
  received_24h: 12,
  received_7d: 80,
  invalid_signature_7d: 0,
  sync_caught_7d: 0,
};

const received: BackofficeWebhookEvent = {
  id: 1,
  platform: "threads",
  kind: "received",
  events_count: 2,
  payload: { entry: "abc" },
  created_at: "2026-07-01T10:00:00+00:00",
};

type Props = ComponentProps<typeof Webhooks>;

function props(events: BackofficeWebhookEvent[], overrides: Partial<Props> = {}): Props {
  return {
    platforms: [
      threads,
      { ...threads, platform: "instagram", status: "missing", sync_caught_7d: 3 },
    ],
    events: {
      data: events,
      links: { first: null, last: null, prev: null, next: null },
      meta: {
        current_page: 1,
        from: 1,
        last_page: 2,
        path: "/backoffice/webhooks",
        per_page: 25,
        to: events.length,
        total: events.length,
      },
    } as Props["events"],
    counts: { all: 1, received: 1, sync_caught: 0, invalid_signature: 0, verification: 0 },
    filters: { platform: "", kind: "" },
    ...overrides,
  };
}

beforeEach(() => {
  resetInertia();
});

it("shows a platform's problems only when it has some", () => {
  render(<Webhooks {...props([])} />);

  const healthy = screen.getByRole("article", { name: "Threads: Healthy" });
  const missing = screen.getByRole("article", { name: "Instagram: Missing comments" });

  expect(within(healthy).queryByText("Missed comments")).toBeNull();
  expect(within(missing).getByText("Missed comments").nextSibling).toHaveTextContent("3");
  expect(within(missing).queryByText("Bad signatures")).toBeNull();
});

it("says what happened in each event", () => {
  render(
    <Webhooks
      {...props([
        received,
        { ...received, id: 2, events_count: 0 },
        { ...received, id: 3, kind: "invalid_signature", events_count: 0 },
        { ...received, id: 4, kind: "verification", payload: { verified: true } },
        { ...received, id: 5, kind: "verification", payload: { verified: false } },
      ])}
    />,
  );

  for (const result of ["2 comments", "No comments", "Rejected", "Accepted", "Refused"]) {
    expect(screen.getByRole("cell", { name: result })).toBeInTheDocument();
  }
});

it("opens and closes the payload of an event", async () => {
  render(<Webhooks {...props([received])} />);

  const button = screen.getByRole("button", { name: "Payload of the Threads event" });

  await userEvent.click(button);
  expect(button).toHaveAttribute("aria-expanded", "true");
  expect(screen.getByText(/"entry": "abc"/)).toBeInTheDocument();

  button.focus();
  await userEvent.keyboard("{Enter}");
  expect(button).toHaveAttribute("aria-expanded", "false");
  expect(screen.queryByText(/"entry": "abc"/)).toBeNull();
});

it("keeps the platform when the tab changes, and goes back to page 1", async () => {
  render(<Webhooks {...props([received], { filters: { platform: "threads", kind: "" } })} />);

  await userEvent.click(screen.getByRole("tab", { name: /Bad signatures/ }));

  expect(router.get).toHaveBeenCalledWith(
    "/backoffice/webhooks",
    { platform: "threads", kind: "invalid_signature" },
    { preserveScroll: true, preserveState: true },
  );
});

it("tells an empty page from filters that match nothing", () => {
  const { rerender } = render(<Webhooks {...props([])} />);

  expect(screen.getByText("No events yet")).toBeInTheDocument();

  rerender(<Webhooks {...props([], { filters: { platform: "", kind: "verification" } })} />);
  expect(screen.getByText("No events match")).toBeInTheDocument();
});
