// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ReportCollection } from "../types";
import { CollectionBanner } from "./collection-banner";

vi.mock("@inertiajs/react", async () => {
  return await import("@/test/inertia");
});

function collection(overrides: Partial<ReportCollection> = {}): ReportCollection {
  return {
    state: "ok",
    reason: null,
    remedy: null,
    last_collected_at: "2026-07-25T09:00:00+00:00",
    cadence_hours: 4,
    polling_window_days: 90,
    ...overrides,
  };
}

describe("CollectionBanner", () => {
  it("does not promise frozen figures for a pause that predates the account", () => {
    render(
      <CollectionBanner collection={collection({ state: "paused", last_collected_at: null })} />,
    );

    expect(screen.queryByText(/frozen at that point/)).not.toBeInTheDocument();
    expect(screen.getByText(/nothing was collected before the pause either/)).toBeInTheDocument();
  });

  it("describes the stored figures as frozen when there are some", () => {
    render(<CollectionBanner collection={collection({ state: "paused" })} />);

    expect(screen.getByText(/frozen at that point/)).toBeInTheDocument();
  });

  it("names the blocking reason instead of promising the next sync", () => {
    render(
      <CollectionBanner
        collection={collection({
          state: "never_collected",
          reason: "permission_missing",
          remedy: "reconnect",
          last_collected_at: null,
        })}
      />,
    );

    expect(
      screen.queryByText(/the first numbers land after the next sync/),
    ).not.toBeInTheDocument();
    expect(screen.getByText(/missing the permission it needs/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Reconnect account" })).toBeInTheDocument();
  });

  it("explains a reconnect the named reason does not account for", () => {
    render(
      <CollectionBanner
        collection={collection({
          state: "partial",
          reason: "metric_deprecated",
          remedy: "reconnect",
        })}
      />,
    );

    expect(
      screen.getByText(/Others are held up by something reconnecting the account fixes/),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Reconnect account" })).toBeInTheDocument();
  });

  it("leaves the reason to speak for itself when the remedy is its own", () => {
    render(
      <CollectionBanner
        collection={collection({
          state: "partial",
          reason: "permission_missing",
          remedy: "reconnect",
        })}
      />,
    );

    expect(screen.queryByText(/Others are held up by/)).not.toBeInTheDocument();
    expect(screen.getByText(/missing the permission it needs/)).toBeInTheDocument();
  });

  it("explains the cadence when nothing is blocking the first collection", () => {
    render(
      <CollectionBanner
        collection={collection({
          state: "never_collected",
          reason: "not_collected_yet",
          remedy: "wait",
          last_collected_at: null,
        })}
      />,
    );

    expect(screen.getByText(/the first numbers land after the next sync/)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Reconnect account" })).not.toBeInTheDocument();
  });
});
