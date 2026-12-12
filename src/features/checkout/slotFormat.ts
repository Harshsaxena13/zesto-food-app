import type { DeliverySlot } from "@zesto/shared";

// Slots are shown in India time, whatever the device's time zone.
const time = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" });
const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }); // YYYY-MM-DD
const SLOT_MS = 30 * 60_000;

/** "5:00 pm – 5:30 pm" */
export const slotWindow = (start: string) =>
  `${time.format(new Date(start))} – ${time.format(new Date(Date.parse(start) + SLOT_MS))}`;

/** "Today" or "Tomorrow", in India time. */
export const slotDay = (start: string, now = new Date()) =>
  dayKey.format(new Date(start)) === dayKey.format(now) ? "Today" : "Tomorrow";

/** Slot starts grouped by day label, in order. */
export function groupSlotsByDay(slots: string[]): [string, string[]][] {
  const groups = new Map<string, string[]>();
  for (const start of slots) {
    const label = slotDay(start);
    groups.set(label, [...(groups.get(label) ?? []), start]);
  }
  return [...groups];
}

/** "As soon as possible" or "Today, 5:00 pm – 5:30 pm". */
export const describeSlot = (slot: DeliverySlot) =>
  slot.type === "asap" ? "As soon as possible" : `${slotDay(slot.start)}, ${slotWindow(slot.start)}`;
