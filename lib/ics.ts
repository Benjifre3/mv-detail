import type { Booking } from "./types";
import { marka } from "@/config/marka";
import { manageUrl, workshopEmail } from "./env";

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");
const utc = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
/** Az iCalendar szabvány 75 bájtos sorokat kér. */
function fold(line: string): string {
  let out = "", size = 0;
  for (const ch of line) {
    const n = Buffer.byteLength(ch);
    if (size + n > 74) { out += "\r\n "; size = 1; }
    out += ch; size += n;
  }
  return out;
}

export function icsFor(b: Booking, forWorkshop = false, now = new Date()): string {
  const status = b.status === "confirmed" ? "CONFIRMED" : b.status === "pending" ? "TENTATIVE" : "CANCELLED";
  const cancelled = status === "CANCELLED";
  const text = forWorkshop
    ? [`${b.name}, ${b.phone}`, `${b.car} (${b.size_label})`, b.note].filter(Boolean).join("\n")
    : [`Telefon: ${marka.telefon.kiirva}`, cancelled ? "" : `Lemondás, áthelyezés: ${manageUrl(b.id)}`].filter(Boolean).join("\n");
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", `PRODID:-//${marka.nev}//Foglalas//HU`, "CALSCALE:GREGORIAN",
    `METHOD:${cancelled ? "CANCEL" : "PUBLISH"}`,
    "BEGIN:VEVENT", `UID:${b.id}@foglalas`, `SEQUENCE:${b.seq}`, `DTSTAMP:${utc(now)}`,
    `DTSTART:${utc(b.starts_at)}`, `DTEND:${utc(b.ends_at)}`,
    `SUMMARY:${esc(forWorkshop ? `${b.package_name}, ${b.car}` : `${marka.nev}: ${b.package_name}`)}`,
    `DESCRIPTION:${esc(text)}`, `ORGANIZER;CN=${marka.nev}:mailto:${workshopEmail()}`, `STATUS:${status}`,
    "END:VEVENT", "END:VCALENDAR", "",
  ].map(fold).join("\r\n");
}
