import { useCallback, useMemo, useRef, useState } from "react";
import { $fetch } from "@/shared/lib/api";
import type { PostMode } from "../domain/post-composer";
import type { AvailableSlot } from "../types";

/** The initial state, for when the sheet opens. */
export type ScheduleSeed = {
  mode: PostMode;
  at: Date | undefined;
};

/** When the post goes out. The free slots are only loaded when they are needed. */
export function useComposerSchedule(
  spaceId: number | string,
  /** Also used for the first render, which comes before the effect. */
  initialSeed: () => ScheduleSeed,
) {
  const [initial] = useState(initialSeed);
  const [mode, setMode] = useState<PostMode>(initial.mode);
  const [scheduledAt, setScheduledAt] = useState<Date | undefined>(initial.at);
  const [availableSlots, setAvailableSlots] = useState<AvailableSlot[]>([]);
  const [selectedSlotMs, setSelectedSlotMs] = useState<string>("");

  /**
   * The last chosen date.
   *
   * An empty date would publish the post right away, so it is restored when the user
   * comes back to scheduling.
   */
  const lastMoment = useRef<Date | undefined>(initial.at);

  const chooseAt = useCallback((date: Date | undefined) => {
    if (date) {
      lastMoment.current = date;
    }

    setScheduledAt(date);
  }, []);

  const reset = useCallback((seed: ScheduleSeed) => {
    lastMoment.current = seed.at;
    setMode(seed.mode);
    setScheduledAt(seed.at);
    setAvailableSlots([]);
    setSelectedSlotMs("");
  }, []);

  const onModeChange = useCallback(
    (value: string) => {
      const next = value as PostMode;

      setMode(next);

      if (next === "draft" || next === "publish") {
        setScheduledAt(undefined);
      }

      if (next === "schedule") {
        setScheduledAt(lastMoment.current ?? new Date());
      }

      // Keep the list, because the menu always shows the next slot.
      if (next !== "slot") {
        setSelectedSlotMs("");

        return;
      }

      $fetch<{ data: AvailableSlot[] }>(`/spaces/${spaceId}/queue`)
        .then((json) => {
          setAvailableSlots(json.data);
          setSelectedSlotMs(json.data.length > 0 ? String(json.data[0].timestamp_ms) : "");
        })
        .catch((e) => {
          return console.error("Failed to fetch queue", e);
        });
    },
    [spaceId],
  );

  /** Load the slots without selecting one, for the menu. */
  const loadSlots = useCallback(() => {
    $fetch<{ data: AvailableSlot[] }>(`/spaces/${spaceId}/queue`)
      .then((json) => {
        return setAvailableSlots(json.data);
      })
      .catch((e) => {
        return console.error("Failed to fetch queue", e);
      });
  }, [spaceId]);

  /** Get the timestamp, or undefined for a draft or to publish right away. */
  const computeAt = useCallback((): number | undefined => {
    if (mode === "schedule" && scheduledAt) {
      return scheduledAt.getTime();
    }

    if (mode === "slot" && selectedSlotMs) {
      return parseInt(selectedSlotMs);
    }

    return undefined;
  }, [mode, scheduledAt, selectedSlotMs]);

  /**
   * Why the post can't be scheduled yet.
   *
   * The server would publish a post without a date right away.
   */
  const issue = useMemo((): string | null => {
    if (mode === "schedule" && !scheduledAt) {
      return "Pick a date and time for this post, or choose Publish Now.";
    }

    if (mode === "slot" && !selectedSlotMs) {
      return availableSlots.length === 0
        ? "There are no posting times to slot this into. Add them in Settings, or pick another option."
        : "Pick one of the available slots, or choose another option.";
    }

    return null;
  }, [mode, scheduledAt, selectedSlotMs, availableSlots.length]);

  return {
    mode,
    scheduledAt,
    setScheduledAt: chooseAt,
    issue,
    availableSlots,
    selectedSlotMs,
    setSelectedSlotMs,
    onModeChange,
    loadSlots,
    computeAt,
    reset,
  };
}
