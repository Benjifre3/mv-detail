import { describe, expect, it } from "vitest";
import { addDays, dayOf, duration, holidays, timeOf, toUtc, weekday } from "../lib/time";
import { slotsForDay } from "../lib/slots";
import { ft, quote } from "../lib/pricing";
import type { Extra, Package, Size } from "../lib/types";

const base = {
  day: "2027-01-05", hours: { open: 14 * 60, close: 19 * 60 }, busy: [], minutes: 180,
  buffer: 30, step: 30, now: new Date("2027-01-01T10:00:00Z"), leadMinutes: 12 * 60,
};
const starts = (d: ReturnType<typeof slotsForDay>) => d.slots.map((s) => s.start);

describe("budapesti idő", () => {
  it("télen egy, nyáron két óra az eltérés", () => {
    expect(toUtc("2027-01-05", 14 * 60).toISOString()).toBe("2027-01-05T13:00:00.000Z");
    expect(toUtc("2027-07-05", 14 * 60).toISOString()).toBe("2027-07-05T12:00:00.000Z");
  });
  it("óraátállítás napján is jó a délelőtti időpont", () => {
    expect(timeOf(toUtc("2027-03-28", 9 * 60))).toBe("09:00");
    expect(timeOf(toUtc("2027-10-31", 9 * 60))).toBe("09:00");
  });
  it("éjfél után már a következő nap", () => {
    expect(dayOf(new Date("2027-01-05T23:30:00Z"))).toBe("2027-01-06");
  });
  it("a hét hétfővel kezdődik", () => {
    expect(weekday("2027-01-04")).toBe(1);
    expect(weekday("2027-01-10")).toBe(7);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});

it("a mozgó ünnepeket is jól számolja", () => {
  const h = (y: number) => holidays(y).map(([d]) => d);
  expect(h(2026)).toEqual(expect.arrayContaining(["2026-04-03", "2026-04-05", "2026-04-06", "2026-05-25"]));
  expect(h(2027)).toEqual(expect.arrayContaining(["2027-03-26", "2027-03-29", "2027-05-17"]));
});

describe("szabad kezdések", () => {
  it("csak az látszik, ami zárásig belefér, várható befejezéssel", () => {
    const d = slotsForDay(base);
    expect(starts(d)).toEqual(["14:00", "14:30", "15:00", "15:30", "16:00"]);
    expect(d.slots[0]).toMatchObject({ start: "14:00", end: "17:00" });
    expect(d.slots.at(-1)!.end).toBe("19:00");
  });
  it("a szünetet a foglalás előtt és után is kihagyja", () => {
    const busy = [{ from: toUtc("2027-01-05", 16 * 60), to: toUtc("2027-01-05", 17 * 60 + 30) }]; // 16:00–17:00 + 30 perc
    const d = slotsForDay({ ...base, minutes: 60, busy });
    expect(starts(d)).toEqual(["14:00", "14:30", "17:30", "18:00"]);
  });
  it("zárt, túl rövid, betelt és elmúlt nap", () => {
    expect(slotsForDay({ ...base, hours: null }).status).toBe("zarva");
    expect(slotsForDay({ ...base, minutes: 360 }).status).toBe("rovid");
    expect(slotsForDay({ ...base, busy: [{ from: toUtc(base.day, 0), to: toUtc(base.day, 1440) }] }).status).toBe("betelt");
    expect(slotsForDay({ ...base, day: "2026-12-31" }).status).toBe("elmult");
  });
  it("a minimális előrejelzési időn belül nem kínál időpontot", () => {
    const now = toUtc("2027-01-05", 8 * 60);
    expect(starts(slotsForDay({ ...base, now, leadMinutes: 7 * 60 }))).toEqual(["15:00", "15:30", "16:00"]);
    expect(slotsForDay({ ...base, now, leadMinutes: 24 * 60 }).status).toBe("elmult");
  });
});

describe("ár és időtartam", () => {
  const pkg = { price: 11990, duration_min: 180, duration_sample: true } as Package;
  const suv = { extra_price: 2000, extra_min: 30 } as Size;
  it("összeadja a méret felárát és idejét", () => {
    expect(quote(pkg, suv, [])).toEqual({ minutes: 210, price: 13990, sample: true });
  });
  it("polírozással vagy egyedi kéréssel nincs összeg", () => {
    expect(quote(pkg, suv, [{ extra_min: 120 } as Extra])).toMatchObject({ minutes: 330, price: null });
    expect(quote({ ...pkg, price: null }, suv, []).price).toBeNull();
  });
  it("magyar formában ír", () => {
    expect(ft(4990)).toBe("4\u00a0990\u00a0Ft");
    expect(duration(90)).toBe("1 óra 30 perc");
  });
});
