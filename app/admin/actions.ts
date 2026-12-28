"use server";
import { randomUUID } from "node:crypto";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { adminDb, signIn, signOut } from "@/lib/auth";
import { BookingError, createBooking, getBooking, moveBooking, setStatus } from "@/lib/booking";
import { db, type Db } from "@/lib/db";
import { adminPassword, safeEqual } from "@/lib/env";
import { email as emailRule, MAX_PHOTO_BYTES, phone as phoneRule, withinLimit } from "@/lib/forms";
import { ImageError, normalizeImage, type Box } from "@/lib/images";
import { notify, whenText } from "@/lib/mail";
import { setRules, getRules } from "@/lib/settings";
import { dayOf, isDay, parseClock, toUtc } from "@/lib/time";
import { importWorks } from "@/lib/works-import";

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const on = (f: FormData, k: string) => f.get(k) === "1";
/** Vissza az oldalra, üzenettel. */
function back(path: string, message: string, bad = false): never {
  const [p, q] = path.split("?");
  const x = new URLSearchParams(q); x.delete("uzenet"); x.delete("hiba");
  x.set(bad ? "hiba" : "uzenet", message);
  redirect(`${p}?${x}`);
}
const safePath = (p: string) => (/^\/admin(\/|\?|$)/.test(p) ? p : "/admin");
function int(v: string, min: number, max: number, what: string, path: string): number {
  const n = Number(v.replace(/[\s\u00a0]/g, "").replace(/Ft$/i, ""));
  if (v === "" || !Number.isInteger(n) || n < min || n > max) back(path, `${what}: egész szám kell ${min} és ${max} között.`, true);
  return n;
}

export async function belep(f: FormData) {
  const d = await db();
  if (!(await withinLimit(d, "belepes", 8, 15))) back("/admin/belepes", "Túl sok próbálkozás. Várj 15 percet.", true);
  if (!safeEqual(s(f, "jelszo"), adminPassword())) back("/admin/belepes", "Nem jó a jelszó.", true);
  await signIn();
  redirect("/admin");
}
export async function kilep() { await signOut(); redirect("/admin/belepes"); }

/* ---------- Foglalások ---------- */
async function change(f: FormData, to: "confirmed" | "declined" | "cancelled", kind: "visszaigazolas" | "elutasitas", done: string) {
  const d = await adminDb(), path = safePath(s(f, "vissza"));
  const b = await setStatus(d, s(f, "id"), to);
  if (!b) back(path, "Ez a foglalás közben megváltozott. Nézd meg újra.", true);
  after(() => notify(d, b, kind));
  back(path, b.email ? `${done} A levelet elküldtük.` : `${done} Nincs e-mail címe, szólj neki telefonon.`);
}
export async function visszaigazol(f: FormData) { await change(f, "confirmed", "visszaigazolas", "Visszaigazolva."); }
export async function elutasit(f: FormData) { await change(f, "declined", "elutasitas", "Elutasítva."); }
export async function lemondat(f: FormData) { await change(f, "cancelled", "elutasitas", "Lemondva, a hely felszabadult."); }

function when(f: FormData, path: string): Date {
  const day = s(f, "nap"), min = parseClock(s(f, "ora"));
  if (!isDay(day) || min === null) back(path, "Adj meg napot és kezdési időt.", true);
  return toUtc(day, min);
}
export async function athelyezAdmin(f: FormData) {
  const d = await adminDb(), id = s(f, "id"), path = `/admin/foglalas/${encodeURIComponent(id)}`;
  const start = when(f, path), old = await getBooking(d, id);
  let error = "", moved = null;
  try { moved = await moveBooking(d, id, start, "admin"); }
  catch (e) { if (!(e instanceof BookingError)) throw e; error = e.code === "taken" ? "Ott már van foglalás, vagy túl közel van hozzá. Válassz másik időt." : e.message; }
  if (!moved) back(path, error, true);
  after(() => notify(d, moved, "athelyezes", old ? whenText(old) : undefined));
  back(path, "Áthelyezve és visszaigazolva.");
}
export async function megjegyzesAdmin(f: FormData) {
  const d = await adminDb(), id = s(f, "id");
  await d.query("UPDATE bookings SET admin_note=$2 WHERE id=$1::uuid", [id, s(f, "admin_note").slice(0, 2000)]);
  back(`/admin/foglalas/${encodeURIComponent(id)}`, "Megjegyzés elmentve.");
}
export type KeziAllapot = { hiba?: string };
/** Telefonon kért időpont. Hiba esetén az űrlap megmarad, ezért állapotot ad vissza. */
export async function keziFelvetel(_: KeziAllapot, f: FormData): Promise<KeziAllapot> {
  const d = await adminDb();
  const day = s(f, "nap"), min = parseClock(s(f, "ora"));
  if (!isDay(day) || min === null) return { hiba: "Adj meg napot és kezdési időt." };
  if (s(f, "nev").length < 2 || s(f, "auto").length < 2) return { hiba: "A név és az autó típusa kell." };
  const ph = phoneRule.safeParse(s(f, "telefon"));
  if (!ph.success) return { hiba: ph.error.issues[0].message };
  const em = s(f, "email") ? emailRule.safeParse(s(f, "email")) : null;
  if (em && !em.success) return { hiba: em.error.issues[0].message };
  let id: string;
  try {
    const b = await createBooking(d, {
      packageId: s(f, "csomag"), sizeId: s(f, "meret"), extraIds: f.getAll("extra").map(String), start: toUtc(day, min),
      car: s(f, "auto").slice(0, 100), name: s(f, "nev").slice(0, 100), phone: ph.data, email: em?.data ?? null, note: s(f, "megjegyzes").slice(0, 1500),
      source: "admin", status: "confirmed", consent: false,
    });
    id = b.id;
    if (b.email) after(() => notify(d, b, "visszaigazolas"));
  } catch (e) {
    if (e instanceof BookingError) return { hiba: e.code === "taken" ? "Ott már van foglalás, vagy túl közel van hozzá. Válassz másik időt." : e.message };
    throw e;
  }
  back(`/admin/foglalas/${id}`, "Felvéve a naptárba.");
}
export async function visszahivva(f: FormData) {
  const d = await adminDb();
  await d.query("UPDATE callbacks SET done = NOT done WHERE id=$1::uuid", [s(f, "id")]);
  redirect("/admin/visszahivasok");
}

/* ---------- Nyitvatartás ---------- */
export async function nyitvatartasMent(f: FormData) {
  const d = await adminDb(), path = "/admin/nyitvatartas";
  const rows: [number, number | null, number | null][] = [];
  for (let i = 1; i <= 7; i++) {
    if (on(f, `zarva${i}`)) { rows.push([i, null, null]); continue; }
    const a = parseClock(s(f, `nyit${i}`)), b = parseClock(s(f, `zar${i}`));
    if (a === null || b === null || b <= a) back(path, "A zárás legyen később, mint a nyitás, vagy jelöld zártnak a napot.", true);
    rows.push([i, a, b]);
  }
  const old = await getRules(d);
  const rules = {
    ...old,
    bufferMin: int(s(f, "bufferMin"), 0, 240, "Szünet", path), stepMin: int(s(f, "stepMin"), 5, 240, "Kezdések sűrűsége", path),
    leadHours: int(s(f, "leadHours"), 0, 336, "Legkorábbi foglalás", path), horizonDays: int(s(f, "horizonDays"), 7, 180, "Előre foglalható napok", path),
    hoursSample: !on(f, "valosOra"), rulesSample: !on(f, "valosSzabaly"),
  };
  await d.tx(async (q) => {
    for (const r of rows) await q.query("UPDATE opening_hours SET open_min=$2, close_min=$3 WHERE weekday=$1", r);
    await setRules(q, rules);
  });
  back(path, "Nyitvatartás elmentve. A naptár már ezzel számol.");
}
export async function zartNapFelvesz(f: FormData) {
  const d = await adminDb(), path = "/admin/nyitvatartas", from = s(f, "tol"), to = s(f, "ig") || from;
  if (!isDay(from) || !isDay(to) || to < from) back(path, "Adj meg egy napot, vagy egy időszak elejét és végét.", true);
  await d.query("INSERT INTO closed_days (day,reason) SELECT g::date,$3 FROM generate_series($1::date,LEAST($2::date,$1::date+365),'1 day') g ON CONFLICT (day) DO UPDATE SET reason=EXCLUDED.reason", [from, to, s(f, "ok").slice(0, 100)]);
  const [{ n }] = await d.query<{ n: number }>("SELECT count(*)::int n FROM bookings WHERE status IN ('pending','confirmed') AND starts_at >= $1 AND starts_at < $2",
    [toUtc(from, 0).toISOString(), toUtc(to, 1440).toISOString()]);
  back(path, n ? `Zárt nap elmentve. Figyelem: erre az időszakra ${n} élő foglalás van, azokat külön helyezd át.` : "Zárt nap elmentve.");
}
export async function zartNapTorol(f: FormData) {
  const d = await adminDb();
  if (isDay(s(f, "nap"))) await d.query("DELETE FROM closed_days WHERE day=$1::date", [s(f, "nap")]);
  back("/admin/nyitvatartas", "A nap újra foglalható.");
}

/* ---------- Csomagok, méretek, kiegészítők ---------- */
export async function csomagMent(f: FormData) {
  const d = await adminDb(), path = "/admin/csomagok", id = s(f, "id"), name = s(f, "name").slice(0, 60);
  if (name.length < 2) back(path, "Adj nevet a csomagnak.", true);
  const price = s(f, "price") === "" ? null : int(s(f, "price"), 0, 1_000_000, "Ár", path);
  const dur = int(s(f, "duration_min"), 15, 1440, "Időtartam", path);
  const contents = JSON.stringify(s(f, "contents").split(/\r?\n/).map((x) => x.trim()).filter(Boolean).slice(0, 20));
  if (id) await d.query("UPDATE packages SET name=$2,price=$3,duration_min=$4,contents=$5::jsonb,suits=$6,duration_sample=$7,active=$8 WHERE id=$1",
    [id, name, price, dur, contents, s(f, "suits").slice(0, 300), !on(f, "valos"), on(f, "active")]);
  else await d.query("INSERT INTO packages (id,name,price,duration_min,contents,suits,duration_sample,active,sort) VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8,(SELECT COALESCE(max(sort),0)+1 FROM packages))",
    [`${slug(name)}-${randomUUID().slice(0, 4)}`, name, price, dur, contents, s(f, "suits").slice(0, 300), !on(f, "valos"), on(f, "active")]);
  back(path, `${name}: elmentve.`);
}
export async function meretMent(f: FormData) {
  const d = await adminDb(), path = "/admin/csomagok";
  await d.query("UPDATE sizes SET label=$2,examples=$3,extra_price=$4,extra_min=$5,sample=$6 WHERE id=$1",
    [s(f, "id"), s(f, "label").slice(0, 60) || "Méret", s(f, "examples").slice(0, 120), int(s(f, "extra_price"), 0, 1_000_000, "Felár", path), int(s(f, "extra_min"), 0, 1440, "Plusz idő", path), !on(f, "valos")]);
  back(path, "Méret elmentve.");
}
export async function kiegeszitoMent(f: FormData) {
  const d = await adminDb(), path = "/admin/csomagok";
  await d.query("UPDATE extras SET label=$2,hint=$3,extra_min=$4,sample=$5 WHERE id=$1",
    [s(f, "id"), s(f, "label").slice(0, 80) || "Kiegészítő", s(f, "hint").slice(0, 200), int(s(f, "extra_min"), 0, 1440, "Plusz idő", path), !on(f, "valos")]);
  back(path, "Kiegészítő elmentve.");
}

/* ---------- Referenciák ---------- */
function slug(t: string): string {
  return t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "munka";
}
export async function munkaMent(f: FormData) {
  const d = await adminDb();
  let id = s(f, "id");
  const path = id ? `/admin/referenciak/${id}` : "/admin/referenciak/uj", title = s(f, "title").slice(0, 100);
  if (title.length < 2) back(path, "Adj címet a munkának.", true);
  const video = s(f, "video_url");
  if (video && !/^https:\/\//.test(video)) back(path, "A videó linkje https:// kezdetű legyen.", true);
  const kind = z.enum(["belso", "kulso", "polirozas"]).catch("belso").parse(s(f, "kind")), brand = s(f, "brand") === "tars" ? "tars" : "mv";
  const v = [title, s(f, "car").slice(0, 100), kind, s(f, "package_id") || null, brand, s(f, "problem").slice(0, 600), s(f, "done").slice(0, 600), video || null,
    !on(f, "valos"), on(f, "featured"), on(f, "published"), int(s(f, "sort") || "0", 0, 999, "Sorrend", path)];
  if (id) await d.query("UPDATE works SET title=$1,car=$2,kind=$3,package_id=(SELECT id FROM packages WHERE id=$4),brand=$5,problem=$6,done=$7,video_url=$8,sample=$9,featured=$10,published=$11,sort=$12 WHERE id=$13::uuid", [...v, id]);
  else {
    let sl = slug(title);
    if ((await d.query("SELECT 1 FROM works WHERE slug=$1", [sl])).length) sl += `-${randomUUID().slice(0, 4)}`;
    [{ id }] = await d.query<{ id: string }>("INSERT INTO works (title,car,kind,package_id,brand,problem,done,video_url,sample,featured,published,sort,slug) VALUES ($1,$2,$3,(SELECT id FROM packages WHERE id=$4),$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING id", [...v, sl]);
  }
  back(`/admin/referenciak/${id}`, "Elmentve.");
}
const boxes = z.array(z.object({ x: z.number(), y: z.number(), w: z.number(), h: z.number() })).max(20);
export async function kepFeltolt(f: FormData): Promise<{ hiba?: string }> {
  const d: Db = await adminDb();
  const file = f.get("kep"), role = z.enum(["elotte", "utana", "reszlet"]).safeParse(f.get("role"));
  if (!(file instanceof File) || !file.size || !role.success) return { hiba: "Válassz képet." };
  if (file.size > MAX_PHOTO_BYTES * 2) return { hiba: "Egy kép legfeljebb 24 MB lehet." };
  let masks: Box[] = [];
  try { masks = boxes.parse(JSON.parse(s(f, "takaras") || "[]")); } catch { return { hiba: "A takarás nem olvasható, rajzold újra." }; }
  try {
    const img = await normalizeImage(Buffer.from(await file.arrayBuffer()), 2880, 88, masks);
    await d.query("INSERT INTO media (work_id,role,alt,width,height,data,sort) VALUES ($1::uuid,$2,$3,$4,$5,$6,(SELECT COALESCE(max(sort),0)+1 FROM media WHERE work_id=$1::uuid))",
      [s(f, "id"), role.data, s(f, "alt").slice(0, 200), img.width, img.height, img.data]);
    return {};
  } catch (e) { if (e instanceof ImageError) return { hiba: e.message }; throw e; }
}
export async function kepTorol(f: FormData) {
  const d = await adminDb();
  await d.query("DELETE FROM media WHERE id=$1::uuid", [s(f, "kepId")]);
  back(`/admin/referenciak/${encodeURIComponent(s(f, "id"))}`, "Kép törölve.");
}
export async function munkaTorol(f: FormData) {
  const d = await adminDb();
  await d.query("DELETE FROM works WHERE id=$1::uuid", [s(f, "id")]);
  back("/admin/referenciak", "Munka törölve.");
}
export async function mappaBeolvas() {
  const d = await adminDb();
  let r = { works: 0, images: 0 }, error = "";
  try { r = await d.tx((q) => importWorks(q)); } catch (e) { error = e instanceof Error ? e.message : String(e); }
  if (error) back("/admin/referenciak", `Nem sikerült beolvasni, semmi nem változott. ${error.slice(0, 300)}`, true);
  back("/admin/referenciak", `Beolvasva: ${r.works} munka, ${r.images} kép.`);
}
