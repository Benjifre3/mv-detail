import { headers } from "next/headers";
import { z } from "zod";
import type { Db } from "./db";
import { sign } from "./env";

const line = (max: number, msg: string) => z.string().trim().min(2, msg).max(max, `Legfeljebb ${max} karakter lehet.`)
  .refine((s) => !/[\r\n]/.test(s), "Egy sorba írd.");
export const phone = z.string().trim().max(30, "Túl hosszú telefonszám.")
  .refine((s) => /^\+?[\d\s()/.-]+$/.test(s) && s.replace(/\D/g, "").length >= 8 && s.replace(/\D/g, "").length <= 15,
    "Írd be a telefonszámodat, például +36 30 123 4567.");
export const email = z.string().trim().max(200).pipe(z.email("Írj be egy működő e-mail címet, például nev@pelda.hu."));

export const bookingForm = z.object({
  packageId: z.string().max(60), sizeId: z.string().max(60), extraIds: z.array(z.string().max(60)).max(10),
  start: z.iso.datetime("Válassz időpontot.").transform((s) => new Date(s)),
  car: line(100, "Írd be az autó típusát, például Škoda Octavia."),
  name: line(100, "Írd be a nevedet."), phone, email,
  note: z.string().trim().max(1500, "Legfeljebb 1500 karakter lehet.").default(""),
  consent: z.literal(true, "Az elküldéshez el kell fogadnod az adatkezelést."),
});
export const callbackForm = z.object({
  name: line(100, "Írd be a nevedet."), phone,
  note: z.string().trim().max(500, "Legfeljebb 500 karakter lehet.").default(""),
  consent: z.literal(true, "Az elküldéshez el kell fogadnod az adatkezelést."),
});

export function fieldErrors(e: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of e.issues) out[String(i.path[0] ?? "form")] ??= i.message;
  return out;
}

export const MAX_PHOTOS = 5;
export const MAX_PHOTO_BYTES = 12 * 1024 * 1024;

/** A látogató IP-címe csak kulccsal hash-elve, egy napra kerül az adatbázisba. */
async function visitorKey(scope: string): Promise<string> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "local";
  return `${scope}:${sign("ip", ip).slice(0, 22)}`;
}
/** Igaz, ha belefér a keretbe. */
export async function withinLimit(db: Db, scope: string, max: number, minutes: number): Promise<boolean> {
  const key = await visitorKey(scope);
  await db.query("DELETE FROM rate_events WHERE at < now() - interval '1 day'");
  const [{ n }] = await db.query<{ n: number }>("SELECT count(*)::int AS n FROM rate_events WHERE key=$1 AND at > now() - make_interval(mins => $2::int)", [key, minutes]);
  if (n >= max) return false;
  await db.query("INSERT INTO rate_events (key) VALUES ($1)", [key]);
  return true;
}

/** Botvédelem: rejtett mező, amit ember nem lát, és a kitöltés minimális ideje. */
export function looksLikeBot(f: FormData): boolean {
  return Boolean(f.get("weboldal")) || !(Number(f.get("eltelt")) >= 2500);
}
export async function sameOrigin(req: Request): Promise<boolean> {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  return URL.canParse(origin) && new URL(origin).host === (req.headers.get("x-forwarded-host") ?? req.headers.get("host"));
}
