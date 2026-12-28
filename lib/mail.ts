import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import nodemailer from "nodemailer";
import { marka } from "@/config/marka";
import { dataDir, type Db } from "./db";
import { manageUrl, siteUrl, workshopEmail } from "./env";
import { icsFor } from "./ics";
import { priceText } from "./pricing";
import { dayLabel, dayOf, duration, timeOf } from "./time";
import type { Booking } from "./types";

export type MailKind = "keres" | "visszaigazolas" | "elutasitas" | "lemondas" | "athelyezes" | "emlekezteto";
type Msg = { to: string; replyTo?: string; subject: string; text: string; ics?: string; cancel?: boolean; kind: string; bookingId?: string };

export const whenText = (b: Pick<Booking, "starts_at" | "ends_at">) =>
  `${dayLabel(dayOf(b.starts_at))}, ${timeOf(b.starts_at)}, kész kb. ${timeOf(b.ends_at)}`;

const html = (text: string) => {
  const e = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/https?:\/\/\S+/g, (u) => `<a href="${u}" style="color:#0A0A0B">${u}</a>`);
  return `<!doctype html><html lang="hu"><body style="margin:0;padding:24px;background:#fff;color:#0A0A0B;font:16px/1.55 Arial,Helvetica,sans-serif"><div style="max-width:560px;white-space:pre-line">${e}</div></body></html>`;
};

async function send(db: Db, m: Msg) {
  let error: string | null = null;
  const mail = {
    from: process.env.MAIL_FROM || `${marka.nev} <${workshopEmail()}>`, to: m.to, replyTo: m.replyTo,
    subject: m.subject, text: m.text, html: html(m.text),
    attachments: m.ics ? [{ filename: "idopont.ics", content: m.ics, contentType: `text/calendar; charset=utf-8; method=${m.cancel ? "CANCEL" : "PUBLISH"}` }] : [],
  };
  try {
    if (process.env.SMTP_URL) await nodemailer.createTransport(process.env.SMTP_URL).sendMail(mail);
    else {
      // Kulcs nélkül a levél naplóba kerül: a .eml fájl bármely levelezőprogramban megnyitható.
      const out = await nodemailer.createTransport({ streamTransport: true, buffer: true }).sendMail(mail);
      const dir = path.join(dataDir(), "emails");
      await mkdir(dir, { recursive: true });
      const file = path.join(dir, `${new Date().toISOString().replace(/[:.]/g, "-")}-${m.kind}.eml`);
      await writeFile(file, out.message as Buffer);
      console.info(`[levél naplózva] ${m.kind}: ${file}`);
    }
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
    console.error(`[levél hiba] ${m.kind}: ${error}`);
  }
  await db.query("INSERT INTO mail_log (booking_id,kind,recipient,subject,error) VALUES ($1,$2,$3,$4,$5)",
    [m.bookingId ?? null, m.kind, m.to, m.subject, error]);
  return error === null;
}

function facts(b: Booking): string {
  const extras = b.extras.length ? `\nKiegészítő: ${b.extras.map((e) => e.label).join(", ")}` : "";
  return `Időpont: ${whenText(b)}\nCsomag: ${b.package_name}${extras}\nAutó: ${b.car} (${b.size_label})\nVárható időtartam: ${duration((b.ends_at.getTime() - b.starts_at.getTime()) / 60000)}\nÁr: ${priceText(b.price)}`;
}

/** Ügyfélnek és műhelynek szóló levelek. A levélhiba nem akasztja meg a foglalást, az admin látja a naplóban. */
export async function notify(db: Db, b: Booking, kind: MailKind, oldWhen?: string) {
  const link = manageUrl(b.id);
  const change = `Ha közbejön valami, itt lemondhatod vagy áthelyezheted:\n${link}`;
  const bye = `\n\nKérdésed van? Hívj: ${marka.telefon.kiirva}\n${marka.nev}`;
  const customer: Record<MailKind, [string, string]> = {
    keres: ["Megkaptuk a kérésedet", `Szia ${b.name}!\n\nMegkaptuk a kérésedet, az időpontot fenntartjuk neked. Ez még nem végleges: hamarosan visszaigazoljuk, és arról külön levelet kapsz.\n\n${facts(b)}\n\n${change}`],
    visszaigazolas: ["Visszaigazoltuk az időpontodat", `Szia ${b.name}!\n\nVárunk az autóval, az időpontod végleges.\n\n${facts(b)}\n\n${change}`],
    elutasitas: ["Ezt az időpontot nem tudjuk vállalni", `Szia ${b.name}!\n\nSajnos ezt az időpontot nem tudjuk vállalni: ${whenText(b)}.\n\nVálassz másikat itt: ${siteUrl()}/idopontfoglalas\nVagy hívj minket, és keresünk neked jót.`],
    lemondas: ["Lemondtad az időpontodat", `Szia ${b.name}!\n\nLemondva: ${whenText(b)}.\n\nHa később újra jönnél, itt foglalhatsz: ${siteUrl()}/idopontfoglalas`],
    athelyezes: [b.status === "confirmed" ? "Áthelyeztük az időpontodat" : "Megkaptuk az új időpontot",
      `Szia ${b.name}!\n\n${b.status === "confirmed" ? "Az új időpontod végleges." : "Az új időpontot fenntartjuk neked. Hamarosan visszaigazoljuk."}\n\n${oldWhen ? `Régi időpont: ${oldWhen}\n` : ""}${facts(b)}\n\n${change}`],
    emlekezteto: ["Holnap várunk az autóval", `Szia ${b.name}!\n\nHolnap találkozunk.\n\n${facts(b)}\n\nVedd ki az autóból az értékeidet és a személyes holmidat.\n\n${change}`],
  };
  const cancel = b.status === "cancelled" || b.status === "declined";
  if (b.email) {
    const [subject, body] = customer[kind];
    await send(db, { to: b.email, replyTo: workshopEmail(), subject, text: body + bye, ics: icsFor(b), cancel, kind: `ugyfel-${kind}`, bookingId: b.id });
  }
  const workshop: Partial<Record<MailKind, string>> = {
    keres: "Új foglalási kérés", lemondas: "Az ügyfél lemondta", athelyezes: "Áthelyezett időpont", visszaigazolas: "Visszaigazolt időpont",
  };
  const title = workshop[kind];
  if (title) await send(db, {
    to: workshopEmail(), replyTo: b.email ?? undefined, subject: `${title}: ${b.package_name}, ${dayLabel(dayOf(b.starts_at), true)} ${timeOf(b.starts_at)}`,
    text: `${title}.\n\n${oldWhen ? `Régi időpont: ${oldWhen}\n` : ""}${facts(b)}\n\nNév: ${b.name}\nTelefon: ${b.phone}\nE-mail: ${b.email ?? "nincs megadva"}\nMegjegyzés: ${b.note || "nincs"}${b.photo_count ? `\nFotók: ${b.photo_count} db` : ""}\n\nMegnyitás: ${siteUrl()}/admin?nap=${dayOf(b.starts_at)}`,
    ics: icsFor(b, true), cancel, kind: `muhely-${kind}`, bookingId: b.id,
  });
}

export const notifyCallback = (db: Db, c: { name: string; phone: string; note: string }) => send(db, {
  to: workshopEmail(), kind: "muhely-visszahivas", subject: `Visszahívást kér: ${c.name}`,
  text: `Név: ${c.name}\nTelefon: ${c.phone}\nMikor és miért: ${c.note || "nem írta meg"}\n\nLista: ${siteUrl()}/admin/visszahivasok`,
});

/** Előző napi emlékeztető. Egy foglaláshoz egyszer megy ki, akkor is, ha többen indítják egyszerre. */
export async function sendReminders(db: Db, now = new Date()): Promise<number> {
  const { addDays, toUtc } = await import("./time");
  const { getBooking } = await import("./booking");
  const day = addDays(dayOf(now), 1);
  if (+timeOf(now).slice(0, 2) < 9) return 0; // reggel 9 előtt nem zavarunk senkit
  const rows = await db.query<{ id: string }>(
    `UPDATE bookings SET reminder_sent_at=now() WHERE status='confirmed' AND email IS NOT NULL AND reminder_sent_at IS NULL
     AND starts_at >= $1 AND starts_at < $2 RETURNING id`, [toUtc(day, 0).toISOString(), toUtc(addDays(day, 1), 0).toISOString()]);
  for (const { id } of rows) { const b = await getBooking(db, id); if (b) await notify(db, b, "emlekezteto"); }
  return rows.length;
}
