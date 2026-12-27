// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ComposerSendButton } from "./composer-schedule-fields";

/** Open the menu at the given local time, and read the suggested times. */
async function suggestedTimesAt(now: Date): Promise<string[]> {
  // Only the date: the menu and the clicks need real timers.
  vi.useFakeTimers({ toFake: ["Date"], now });

  render(
    <ComposerSendButton
      label="Schedule"
      mode="schedule"
      onModeChange={vi.fn()}
      scheduledAt={now}
      onScheduledAtChange={vi.fn()}
      availableSlots={[]}
      selectedSlotMs=""
      onSlotChange={vi.fn()}
      canChoose
      disabled={false}
    />,
  );

  await userEvent.click(screen.getByRole("button", { name: /^Choose when/ }));

  const suggestions = screen.getByRole("radiogroup", { name: "Suggested times" });

  return within(suggestions)
    .getAllByRole("radio")
    .map((option) => {
      return option.firstElementChild?.textContent ?? "";
    });
}

describe("ComposerSendButton suggested times", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("suggests in an hour, tomorrow and next Monday", async () => {
    const wednesday = new Date(2026, 11, 23, 14, 12);

    expect(await suggestedTimesAt(wednesday)).toEqual([
      "Today, 15:15",
      "Tomorrow, 09:00",
      "Mon 28, 09:00",
    ]);
  });

  it("suggests Monday once on a Sunday, when it is also tomorrow", async () => {
    const sunday = new Date(2026, 11, 27, 14, 12);

    expect(await suggestedTimesAt(sunday)).toEqual(["Today, 15:15", "Tomorrow, 09:00"]);
  });
});
