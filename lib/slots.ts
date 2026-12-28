import { addDays, dayOf, timeOf, toUtc } from "./time";

export type Interval = { from: Date; to: Date };
export type DayStatus = "szabad" | "betelt" | "zarva" | "rovid" | "elmult";
/** Kezdés: UTC időpont, kiírt kezdés, kiírt várható befejezés. */
export type Slot = { at: string; start: string; end: string };
export type Day = { day: string; status: DayStatus; slots: Slot[] };

export type DayInput = {
  day: string;
  hours: { open: number; close: number } | null;
  /** Foglalt sávok, a szünettel együtt. */
  busy: Interval[];
  minutes: number; buffer: number; step: number;
  now: Date; leadMinutes: number;
};

/** Egy nap kezdési időpontjai. Csak olyan kezdés kerül be, amelybe a munka zárásig belefér. */
export function slotsForDay(i: DayInput): Day {
  if (i.day < dayOf(i.now)) return { day: i.day, status: "elmult", slots: [] };
  if (!i.hours) return { day: i.day, status: "zarva", slots: [] };
  const { open, close } = i.hours;
  if (open + i.minutes > close) return { day: i.day, status: "rovid", slots: [] };

  const earliest = i.now.getTime() + i.leadMinutes * 60_000;
  const slots: Slot[] = [];
  let blocked = false;
  for (let m = open; m + i.minutes <= close; m += i.step) {
    const start = toUtc(i.day, m);
    if (start.getTime() < earliest) continue;
    const end = new Date(start.getTime() + i.minutes * 60_000);
    const until = end.getTime() + i.buffer * 60_000;
    if (i.busy.some((b) => start.getTime() < b.to.getTime() && b.from.getTime() < until)) { blocked = true; continue; }
    slots.push({ at: start.toISOString(), start: timeOf(start), end: timeOf(end) });
  }
  if (slots.length) return { day: i.day, status: "szabad", slots };
  return { day: i.day, status: blocked ? "betelt" : "elmult", slots: [] };
}

export function daysBetween(from: string, count: number): string[] {
  return Array.from({ length: count }, (_, n) => addDays(from, n));
}
