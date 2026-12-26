// @vitest-environment jsdom

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Webhook } from "../types";
import { WebhooksList } from "./webhooks-list";

const webhook = (overrides: Partial<Webhook>): Webhook => {
  return {
    id: 1,
    url: "https://example.com/hook",
    events: ["post.published"],
    is_active: true,
    created_at: "2026-12-01T09:00:00Z",
    updated_at: "2026-12-01T09:00:00Z",
    ...overrides,
  };
};

describe("WebhooksList", () => {
  it("names the endpoint each action works on", async () => {
    const off = webhook({ id: 2, url: "https://example.com/off", is_active: false });
    const onToggleActive = vi.fn();
    const onRotate = vi.fn();
    const onDelete = vi.fn();

    render(
      <WebhooksList
        webhooks={[webhook({}), off]}
        onToggleActive={onToggleActive}
        onRotate={onRotate}
        onDelete={onDelete}
      />,
    );

    const row = screen.getAllByRole("listitem")[1];

    expect(within(row).getByText("Inactive")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Enable https://example.com/off" }));
    await userEvent.click(
      screen.getByRole("button", {
        name: "Issue a new signing secret for https://example.com/off",
      }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Delete https://example.com/off" }));

    expect(onToggleActive).toHaveBeenCalledWith(off);
    expect(onRotate).toHaveBeenCalledWith(off);
    expect(onDelete).toHaveBeenCalledWith(off);
  });
});
