import type { Db, Sql } from "./db";
import { addDays, dayOf, toUtc, weekday } from "./time";
import { daysBetween, slotsForDay, type Day } from "./slots";
import { quote } from "./pricing";
import { getClosedDays, getExtras, getOpening, getPackages, getRules, getSizes } from "./settings";
import type { Booking } from "./types";

/** A felhasználónak kiírható hiba. */
export class BookingError extends Error {
  constructor(message: string, public code: "taken" | "invalid" | "gone" = "invalid") { super(message); }
}
const TAKEN = "Ezt az időpontot közben lefoglalták. Válassz másikat, a többi adatod megmaradt.";

export type Choice = { packageId: string; sizeId: string; extraIds: string[] };

export async function resolveChoice(sql: Sql, c: Choice, all = false) {
  const [packages, sizes, extras] = [await getPackages(sql, all), await getSizes(sql), await getExtras(sql)];
  const pkg = packages.find((p) => p.id === c.packageId);
  const size = sizes.find((s) => s.id === c.sizeId);
  if (!pkg) throw new BookingError("Válassz csomagot.");
  if (!size) throw new BookingError("Válaszd ki az autó méretét.");
  // Ha maga a csomag a polírozás, a polírozás kiegészítő nem számít kétszer.
  const chosen = extras.filter((e) => c.extraIds.includes(e.id) && e.id !== pkg.id);
  return { pkg, size, extras: chosen, ...quote(pkg, size, chosen) };
}

/** A teljes foglalható időszak napjai a megadott időtartamhoz. */
export async function availability(sql: Sql, minutes: number, opts: { now?: Date; ignore?: string } = {}): Promise<Day[]> {
  const now = opts.now ?? new Date();
  const today = dayOf(now);
  const rules = await getRules(sql);
  const opening = await getOpening(sql);
  const closed = new Set((await getClosedDays(sql, today)).map((c) => c.day));
  const last = addDays(today, rules.horizonDays + 1);
  const busy = (await sql.query<{ from: Date; to: Date }>(
    `SELECT starts_at AS "from", blocks_until AS "to" FROM bookings
     WHERE status IN ('pending','confirmed') AND blocks_until > $1 AND starts_at < $2 AND ($3::uuid IS NULL OR id <> $3::uuid)`,
    [toUtc(today, 0).toISOString(), toUtc(last, 0).toISOString(), opts.ignore ?? null])).map((b) => ({ from: new Date(b.from), to: new Date(b.to) }));

  return daysBetween(today, rules.horizonDays + 1).map((day) => {
    const o = opening.find((x) => x.weekday === weekday(day));
    const hours = !o || o.open_min === null || o.close_min === null || closed.has(day) ? null : { open: o.open_min, close: o.close_min };
    return slotsForDay({ day, hours, busy, minutes, buffer: rules.bufferMin, step: rules.stepMin, now, leadMinutes: rules.leadHours * 60 });
  });
}

const SELECT = `SELECT b.*, (SELECT count(*)::int FROM booking_photos p WHERE p.booking_id=b.id) AS photo_count FROM bookings b`;
function hydrate(b: Booking): Booking {
  return { ...b, starts_at: new Date(b.starts_at), ends_at: new Date(b.ends_at), blocks_until: new Date(b.blocks_until), created_at: new Date(b.created_at) };
}
export async function getBooking(sql: Sql, id: string): Promise<Booking | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [b] = await sql.query<Booking>(`${SELECT} WHERE b.id=$1`, [id]);
  return b ? hydrate(b) : null;
}
export async function listBookings(sql: Sql, from: Date, to: Date): Promise<Booking[]> {
  return (await sql.query<Booking>(`${SELECT} WHERE b.starts_at >= $1 AND b.starts_at < $2 ORDER BY b.starts_at`,
    [from.toISOString(), to.toISOString()])).map(hydrate);
}
export async function listPending(sql: Sql): Promise<Booking[]> {
  return (await sql.query<Booking>(`${SELECT} WHERE b.status='pending' AND b.ends_at > now() ORDER BY b.starts_at`)).map(hydrate);
}

/**
 * 23P01: a Postgres kizárási szabálya utasította el, mert a sáv ütközik egy élő foglalással.
 * 40P01: két egyszerre érkező, ütköző beszúrás holtpontja. Az egyik ilyenkor is bekerül, a másik ütközött.
 */
function overlap(e: unknown): boolean {
  const code = typeof e === "object" && e !== null ? (e as { code?: string }).code : undefined;
  return code === "23P01" || code === "40P01";
}
/** Sorba állítja a naptárba írókat, hogy ne legyen holtpont. A védelmet a kizárási szabály adja, nem ez. */
const lockCalendar = (sql: Sql) => sql.query("SELECT pg_advisory_xact_lock(730133)");

export type NewBooking = Choice & {
  start: Date; car: string; name: string; phone: string; email: string | null; note: string;
  photos?: Buffer[]; source: "web" | "admin"; status?: "pending" | "confirmed"; consent: boolean;
};

export async function createBooking(db: Db, n: NewBooking, now = new Date()): Promise<Booking> {
  const id = await db.tx(async (sql) => {
    await lockCalendar(sql);
    const c = await resolveChoice(sql, n, n.source === "admin");
    if (n.source === "web") {
      const day = (await availability(sql, c.minutes, { now })).find((d) => d.day === dayOf(n.start));
      if (!day?.slots.some((s) => s.at === n.start.toISOString())) throw new BookingError(TAKEN, "taken");
    }
    const rules = await getRules(sql);
    const ends = new Date(n.start.getTime() + c.minutes * 60_000);
    const until = new Date(ends.getTime() + rules.bufferMin * 60_000);
    const [row] = await sql.query<{ id: string }>(
      `INSERT INTO bookings (status,source,package_id,package_name,size_id,size_label,extras,car,price,starts_at,ends_at,blocks_until,name,phone,email,note,consent_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) RETURNING id`,
      [n.status ?? "pending", n.source, c.pkg.id, c.pkg.name, c.size.id, c.size.label,
        JSON.stringify(c.extras.map((e) => ({ id: e.id, label: e.label }))), n.car, c.price,
        n.start.toISOString(), ends.toISOString(), until.toISOString(), n.name, n.phone, n.email, n.note, n.consent ? now.toISOString() : null]);
    for (const [i, p] of (n.photos ?? []).entries())
      await sql.query("INSERT INTO booking_photos (booking_id,data,sort) VALUES ($1,$2,$3)", [row.id, p, i]);
    return row.id;
  }).catch((e) => { throw overlap(e) ? new BookingError(TAKEN, "taken") : e; });
  return (await getBooking(db, id))!;
}

/** Áthelyezés az eredeti időtartammal. Az ügyfél által kért új időpont újra visszaigazolásra vár. */
export async function moveBooking(db: Db, id: string, start: Date, by: "customer" | "admin", now = new Date()): Promise<Booking> {
  const gone = () => new BookingError("Ez a foglalás már nem él, ezért nem helyezhető át.", "gone");
  await db.tx(async (sql) => {
    await lockCalendar(sql);
    const b = await getBooking(sql, id);
    if (!b || (b.status !== "pending" && b.status !== "confirmed")) throw gone();
    const minutes = (b.ends_at.getTime() - b.starts_at.getTime()) / 60_000;
    if (by === "customer") {
      if (b.starts_at <= now) throw new BookingError("Az időpont már elkezdődött. Hívj minket telefonon.", "gone");
      const day = (await availability(sql, minutes, { now, ignore: id })).find((d) => d.day === dayOf(start));
      if (!day?.slots.some((s) => s.at === start.toISOString())) throw new BookingError(TAKEN, "taken");
    }
    const rules = await getRules(sql);
    const ends = new Date(start.getTime() + minutes * 60_000);
    const rows = await sql.query(
      `UPDATE bookings SET starts_at=$2, ends_at=$3, blocks_until=$4, status=$5, seq=seq+1, reminder_sent_at=NULL
       WHERE id=$1 AND status IN ('pending','confirmed') RETURNING id`,
      [id, start.toISOString(), ends.toISOString(), new Date(ends.getTime() + rules.bufferMin * 60_000).toISOString(), by === "admin" ? "confirmed" : "pending"]);
    if (!rows.length) throw gone();
  }).catch((e) => { throw overlap(e) ? new BookingError(TAKEN, "taken") : e; });
  return (await getBooking(db, id))!;
}

const allowed = { confirmed: ["pending"], declined: ["pending"], cancelled: ["pending", "confirmed"] } as const;
/** Állapotváltás. Null, ha közben már más állapotba került. */
export async function setStatus(db: Db, id: string, to: keyof typeof allowed): Promise<Booking | null> {
  const rows = await db.query(`UPDATE bookings SET status=$2, seq=seq+1 WHERE id=$1 AND status = ANY($3::text[]) RETURNING id`,
    [id, to, `{${allowed[to].join(",")}}`]);
  return rows.length ? getBooking(db, id) : null;
}
