import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { dataDir } from "./db";
import { marka } from "@/config/marka";

export const siteUrl = () => (process.env.SITE_URL || `http://localhost:${process.env.PORT || 3000}`).replace(/\/+$/, "");
/** Csak a tulajdonos jóváhagyása után kerülhet a keresőkbe. */
export const isLive = () => process.env.OLDAL_ELES === "1";
export const workshopEmail = () => process.env.WORKSHOP_EMAIL || marka.email;

/** Helyi futtatásnál a hiányzó titkot egyszer legenerálja, és a .data mappában őrzi. */
function localSecret(file: string, make: () => string, hint?: string): string {
  const f = path.join(dataDir(), file);
  try { return readFileSync(f, "utf8").trim(); } catch { /* még nincs */ }
  if (process.env.DATABASE_URL && process.env.NODE_ENV === "production")
    throw new Error(`Hiányzó beállítás: ${hint}. Lásd .env.example.`);
  mkdirSync(dataDir(), { recursive: true });
  const v = make();
  writeFileSync(f, v + "\n", { flag: "wx" });
  console.info(`[${marka.nev}] ${hint} nincs beállítva, generáltam egyet: ${f}`);
  return v;
}

export const appSecret = () => process.env.APP_SECRET || localSecret("titok.txt", () => randomBytes(32).toString("hex"), "APP_SECRET");
export const adminPassword = () => process.env.ADMIN_PASSWORD || localSecret("admin-jelszo.txt", () => randomBytes(9).toString("base64url"), "ADMIN_PASSWORD");

export const sign = (scope: string, value: string) => createHmac("sha256", appSecret()).update(`${scope}:${value}`).digest("base64url");
export function safeEqual(a: string, b: string): boolean {
  const x = createHmac("sha256", "cmp").update(a).digest(), y = createHmac("sha256", "cmp").update(b).digest();
  return timingSafeEqual(x, y);
}

/** Lemondási és áthelyezési link: a foglalás azonosítója aláírva. */
export const manageToken = (id: string) => `${id}.${sign("foglalas", id)}`;
export const manageUrl = (id: string) => `${siteUrl()}/foglalas/${manageToken(id)}`;
export function readToken(token: string): string | null {
  const [id, sig] = decodeURIComponent(token).split(".");
  return id && sig && safeEqual(sig, sign("foglalas", id)) ? id : null;
}
