import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startPostgres } from "./pg";
import { migrate, openLocal, openPostgres, type Db } from "../lib/db";
import { availability, BookingError, createBooking, moveBooking, setStatus, type NewBooking } from "../lib/booking";
import { addDays, dayOf, toUtc, weekday } from "../lib/time";

const now = new Date();
const at = (n: number, h: number, m = 0) => {
  let d = addDays(dayOf(now), 7 + n * 7);
  while (weekday(d) !== 6) d = addDays(d, 1); // szombat, 9:00–18:00
  return toUtc(d, h * 60 + m);
};
const req = (start: Date, o: Partial<NewBooking> = {}): NewBooking => ({
  packageId: "alap", sizeId: "kicsi", extraIds: [], start, car: "Teszt autó", name: "Teszt Elek", phone: "+36301234567",
  email: "teszt@example.com", note: "", source: "web", consent: true, ...o,
});
const settle = async (p: Promise<unknown>[]) => {
  const r = await Promise.allSettled(p);
  return { ok: r.filter((x) => x.status === "fulfilled").length, errors: r.flatMap((x) => (x.status === "rejected" ? [x.reason] : [])) };
};
const live = async (db: Db, from: Date, to: Date) => (await db.query<{ n: number }>(
  "SELECT count(*)::int n FROM bookings WHERE status IN ('pending','confirmed') AND starts_at >= $1 AND starts_at < $2", [from.toISOString(), to.toISOString()]))[0].n;

let server: Awaited<ReturnType<typeof startPostgres>> | undefined;

/** Ugyanaz a tesztsor valódi Postgresen (külön kapcsolatok, tényleges versenyhelyzet) és a beépített helyi adatbázison. */
const engines: [string, () => Promise<Db>][] = [
  ["Postgres szerver", async () => { server = await startPostgres(); return openPostgres(server.url); }],
  ["beépített helyi adatbázis", () => openLocal()],
];

afterAll(() => server?.stop());

describe.each(engines)("átfedés-védelem: %s", (_name, open) => {
  let db: Db;
  beforeAll(async () => { db = await open(); await migrate(db); await db.query("DELETE FROM closed_days"); });
  afterAll(() => db?.close());

  it("két egyszerre küldött, azonos időpontú foglalásból egy jön létre", async () => {
    const r = await settle([createBooking(db, req(at(0, 10))), createBooking(db, req(at(0, 10)))]);
    expect(r.ok).toBe(1);
    expect(r.errors[0]).toBeInstanceOf(BookingError);
    expect((r.errors[0] as BookingError).code).toBe("taken");
    expect(await live(db, at(0, 0), at(0, 23))).toBe(1);
  });

  it("tíz részben átfedő kérésből is csak egy marad", async () => {
    const r = await settle(Array.from({ length: 10 }, (_, i) =>
      createBooking(db, req(at(1, 11, (i % 3) * 30), { packageId: "premium-deluxe" }))));
    expect(r.ok).toBe(1);
    expect(await live(db, at(1, 0), at(1, 23))).toBe(1);
  });

  it("az adatbázis akkor is visszautasítja az átfedést, ha a program ellenőrzését megkerülik", async () => {
    const ins = () => db.query(
      `INSERT INTO bookings (package_id,package_name,size_id,size_label,car,starts_at,ends_at,blocks_until,name,phone)
       VALUES ('alap','Alap','kicsi','Kicsi','x',$1,$2,$2,'x','x')`, [at(2, 10).toISOString(), at(2, 12).toISOString()]);
    const r = await settle([ins(), ins()]);
    expect(r.ok).toBe(1);
    // 23P01: kizárási szabály, 40P01: a két beszúrás holtpontja. Mindkettő elutasítás, sor nem marad utána.
    expect(["23P01", "40P01"]).toContain((r.errors[0] as { code: string }).code);
    expect(await live(db, at(2, 0), at(2, 23))).toBe(1);
  });

  it("a függő kérés foglalja a helyet, a lemondott felszabadítja", async () => {
    const b = await createBooking(db, req(at(3, 9)));
    expect(b.status).toBe("pending");
    const slots = async () => (await availability(db, 60)).find((d) => d.day === dayOf(at(3, 9)))!.slots.map((s) => s.start);
    expect(await slots()).not.toContain("09:00");
    expect(await slots()).not.toContain("10:00"); // 10:00-ig tart, utána 30 perc szünet
    expect(await slots()).toContain("10:30");
    await setStatus(db, b.id, "cancelled");
    expect(await slots()).toContain("09:00");
  });

  it("áthelyezni sem lehet foglalt helyre, kézi felvétel sem fedhet át", async () => {
    const a = await createBooking(db, req(at(4, 9)));
    const b = await createBooking(db, req(at(4, 14)));
    await expect(moveBooking(db, b.id, a.starts_at, "admin")).rejects.toMatchObject({ code: "taken" });
    await expect(createBooking(db, req(at(4, 9, 15), { source: "admin" }))).rejects.toMatchObject({ code: "taken" });
    const moved = await moveBooking(db, b.id, at(4, 14, 30), "customer"); // a saját régi sávja nem számít ütközésnek
    expect(moved.status).toBe("pending");
    expect(moved.seq).toBe(1);
  });

  it("nyitvatartáson kívüli vagy kitalált időpont nem foglalható a weboldalról", async () => {
    await expect(createBooking(db, req(at(5, 20)))).rejects.toBeInstanceOf(BookingError);
    await expect(createBooking(db, req(at(5, 9, 7)))).rejects.toBeInstanceOf(BookingError);
  });
});
