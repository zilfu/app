import type { Slot } from "@/shared/types";

/** Group the slots by weekday (1 is Monday). */
export function groupSlotsByDay(slots: Slot[]): Record<number, Slot[]> {
  return slots.reduce<Record<number, Slot[]>>((acc, slot) => {
    (acc[slot.day_of_week] ??= []).push(slot);

    return acc;
  }, {});
}
