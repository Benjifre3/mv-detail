/** Időzóna-segédek. Az adatbázis UTC-t tárol, minden kiírás és számolás budapesti idő szerint megy. */
export const TZ = "Europe/Budapest";

const parts = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ, hourCycle: "h23",
  year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
});

function read(d: Date) {
  const o: Record<string, string> = {};
  for (const p of parts.formatToParts(d)) o[p.type] = p.value;
  return o;
}

/** "2026-12-24" budapesti idő szerint */
export function dayOf(d: Date): string {
  const p = read(d);
  return `${p.year}-${p.month}-${p.day}`;
}

/** "14:00" budapesti idő szerint */
export function timeOf(d: Date): string {
  const p = read(d);
  return `${p.hour}:${p.minute}`;
}

function offsetMs(d: Date): number {
  const p = read(d);
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return asUtc - Math.floor(d.getTime() / 1000) * 1000;
}

/** Budapesti nap + perc éjféltől -> UTC időpont. Az óraátállítást is kezeli. */
export function toUtc(day: string, minutes: number): Date {
  const [y, m, d] = day.split("-").map(Number);
  const wall = Date.UTC(y, m - 1, d, 0, minutes);
  let guess = wall - offsetMs(new Date(wall));
  guess = wall - offsetMs(new Date(guess));
  return new Date(guess);
}

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** 1 = hétfő … 7 = vasárnap */
export function weekday(day: string): number {
  return new Date(`${day}T00:00:00Z`).getUTCDay() || 7;
}

export function isDay(s: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`))
    && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;
}

export function parseClock(s: string): number | null {
  const m = /^([01]?\d|2[0-4]):([0-5]\d)$/.exec(s.trim());
  if (!m) return null;
  const v = +m[1] * 60 + +m[2];
  return v <= 1440 ? v : null;
}

export function clock(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}

const longDay = new Intl.DateTimeFormat("hu-HU", { timeZone: "UTC", month: "long", day: "numeric", weekday: "long" });
const shortDay = new Intl.DateTimeFormat("hu-HU", { timeZone: "UTC", month: "short", day: "numeric", weekday: "short" });

/** "december 26., szombat" */
export function dayLabel(day: string, short = false): string {
  return (short ? shortDay : longDay).format(new Date(`${day}T00:00:00Z`));
}

export function duration(min: number): string {
  const h = Math.floor(min / 60), m = min % 60;
  return [h ? `${h} óra` : "", m ? `${m} perc` : ""].filter(Boolean).join(" ") || "0 perc";
}

/** Magyar munkaszüneti napok egy évben: nap és név. */
export function holidays(year: number): [string, string][] {
  // Húsvétvasárnap a Gergely-naptár szerint (Meeus-algoritmus).
  const a = year % 19, b = Math.floor(year / 100), c = year % 100, d = Math.floor(b / 4), e = b % 4;
  const g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  const easter = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return [
    [`${year}-01-01`, "újév"], [`${year}-03-15`, "nemzeti ünnep"], [addDays(easter, -2), "nagypéntek"], [easter, "húsvét"], [addDays(easter, 1), "húsvét"],
    [`${year}-05-01`, "a munka ünnepe"], [addDays(easter, 49), "pünkösd"], [addDays(easter, 50), "pünkösd"], [`${year}-08-20`, "államalapítás"],
    [`${year}-10-23`, "nemzeti ünnep"], [`${year}-11-01`, "mindenszentek"], [`${year}-12-24`, "szenteste"], [`${year}-12-25`, "karácsony"], [`${year}-12-26`, "karácsony"],
  ];
}
