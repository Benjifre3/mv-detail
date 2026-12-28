import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
import { createBooking, setStatus } from "../lib/booking";
import { migrate, openLocal, type Db } from "../lib/db";
import { sendReminders } from "../lib/mail";
import { addDays, dayOf, toUtc } from "../lib/time";

let db: Db;
const dir = mkdtempSync(path.join(tmpdir(), "mv-emlek-"));
beforeAll(async () => {
  process.env.DATA_DIR = dir; delete process.env.SMTP_URL;
  db = await openLocal(); await migrate(db); await db.query("DELETE FROM closed_days");
});
afterAll(() => db?.close());

it("előző nap egyszer küld emlékeztetőt, és csak a visszaigazolt foglalásra", async () => {
  const day = addDays(dayOf(new Date()), 10), eve = addDays(day, -1);
  const add = (h: number, email: string) => createBooking(db, { packageId: "alap", sizeId: "kicsi", extraIds: [], start: toUtc(day, h * 60), car: "Teszt autó",
    name: "Teszt Elek", phone: "+36301234567", email, note: "", source: "web", consent: true });
  const kesz = await add(15, "kesz@example.com");
  await add(17, "fuggo@example.com");
  await setStatus(db, kesz.id, "confirmed");

  expect(await sendReminders(db, toUtc(addDays(eve, -1), 12 * 60))).toBe(0); // két nappal előtte még nem
  expect(await sendReminders(db, toUtc(eve, 8 * 60))).toBe(0); // reggel 8-kor még nem
  expect(await sendReminders(db, toUtc(eve, 10 * 60))).toBe(1);
  expect(await sendReminders(db, toUtc(eve, 11 * 60))).toBe(0); // másodszor már nem

  const levelek = readdirSync(path.join(dir, "emails")).filter((f) => f.includes("emlekezteto"));
  expect(levelek).toHaveLength(1);
  expect(readFileSync(path.join(dir, "emails", levelek[0]), "utf8")).toContain("kesz@example.com");
});
